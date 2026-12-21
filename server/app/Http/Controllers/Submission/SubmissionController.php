<?php

namespace App\Http\Controllers\Submission;

use App\Http\Controllers\Controller;
use App\Http\Requests\Submission\GradeSubmissionRequest;
use App\Http\Requests\Submission\IndexSubmissionRequest;
use App\Http\Requests\Submission\StoreSubmissionRequest;
use App\Http\Resources\Submission\SubmissionResource;
use App\Http\Resources\Dashboard\PendingDashboardSubmissionResource;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\Submission;
use App\Models\Task;
use App\Services\LessonCompletion;
use App\Services\LearningAi\GradingAssistant;
use App\Services\LearningAi\QuizFeedback;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class SubmissionController extends Controller
{
    public function pending(Request $request): AnonymousResourceCollection
    {
        $request->validate([
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
        ]);

        return PendingDashboardSubmissionResource::collection(
            Submission::pendingForInstructor($request->user()->id)->withPendingReviewDetails()->with('student:id,name')
                ->paginate($request->integer('per_page', 15), ['id', 'task_id', 'student_id', 'attempt_number', 'submitted_at'])
                ->withQueryString()
        );
    }

    public function index(IndexSubmissionRequest $request, Course $course, Lesson $lesson, Task $task): AnonymousResourceCollection
    {
        $query = $task->submissions()->with('task')->orderBy('id');
        if ($request->routeIs('student.*')) {
            $query->where('student_id', $request->user()->id);
        } else {
            $query->with('student:id,name');
        }

        return SubmissionResource::collection($query->paginate($request->integer('per_page', 15))->withQueryString());
    }

    public function store(StoreSubmissionRequest $request, Course $course, Lesson $lesson, Task $task): JsonResponse
    {
        $submission = DB::transaction(function () use ($request, $course, $lesson, $task): Submission {
            $locked = $this->lockTask($course, $lesson, $task);
            $enrollment = $locked->lesson->course->enrollments()->where('student_id', $request->user()->id)->lockForUpdate()->first();
            Gate::authorize('participate', [Submission::class, $locked]);

            if ($locked->due_at !== null && $locked->due_at->isPast()) {
                throw ValidationException::withMessages(['task' => ['The submission deadline has passed.']]);
            }

            $data = $request->dataFor($locked);
            $attempt = (int) $locked->submissions()->where('student_id', $request->user()->id)->max('attempt_number') + 1;
            abort_if($attempt > 4294967295, 409, 'The maximum attempt number has been reached.');
            $grade = null;

            if ($this->isAutomaticQuiz($locked)) {
                $earned = 0;
                $total = 0;
                foreach ($locked->questions as $question) {
                    $total += $question['points'];
                    if ($data['answers'][$question['id']] === $question['correct_option_id']) {
                        $earned += $question['points'];
                    }
                }
                $grade = (int) round(100 * $earned / $total);
            }

            $submission = $locked->submissions()->create([
                ...$data,
                'student_id' => $request->user()->id,
                'attempt_number' => $attempt,
                'grade' => $grade,
                'status' => $grade === null ? 'submitted' : 'graded',
                'submitted_at' => now(),
                'graded_at' => $grade === null ? null : now(),
            ]);
            app(LessonCompletion::class)->sync($enrollment, $locked->lesson);

            return $submission;
        });

        return (new SubmissionResource($submission->refresh()->load('task')))->response()->setStatusCode(201)
            ->header('Location', route('student.courses.lessons.tasks.submissions.show', [$course, $lesson, $task, $submission]));
    }

    public function show(Request $request, Course $course, Lesson $lesson, Task $task, Submission $submission): SubmissionResource
    {
        $ability = $request->routeIs('student.*') ? 'participate' : 'review';
        Gate::authorize($ability, [Submission::class, $task]);
        if ($request->routeIs('student.*')) {
            abort_unless($submission->student_id === $request->user()->id, 403);
        }
        Gate::authorize('view', $submission);

        return new SubmissionResource($submission->load('task'));
    }

    public function explain(Request $request, Course $course, Lesson $lesson, Task $task,
        Submission $submission, QuizFeedback $feedback): JsonResponse
    {
        Gate::authorize('participate', [Submission::class, $task]);
        abort_unless($submission->student_id === $request->user()->id, 403);
        abort_unless($task->type === 'quiz' && $submission->status === 'graded' && $submission->grade !== null,
            409, 'Quiz feedback is available after grading.');

        $questionId = $request->validate(['question_id' => ['required', 'string', 'max:255']])['question_id'];
        $question = collect($task->questions)->firstWhere('id', '===', $questionId);
        $selectedId = $submission->answers[$questionId] ?? null;
        $correctId = $question['correct_option_id'] ?? null;
        $options = collect($question['options'] ?? []);
        $selected = $options->firstWhere('id', '===', $selectedId);
        $correct = $options->firstWhere('id', '===', $correctId);
        abort_unless(($question['type'] ?? null) === 'multiple_choice' && $selected && $correct && $selectedId !== $correctId,
            422, 'Choose a missed multiple-choice question from this attempt.');

        return response()->json(['data' => $feedback->explain([
            'language' => $course->language,
            'lesson_title' => $lesson->title,
            'lesson_content' => mb_substr($lesson->content ?? '', 0, 12000),
            'question' => $question['prompt'],
            'selected_answer' => $selected['text'],
            'correct_answer' => $correct['text'],
        ])]);
    }

    public function update(GradeSubmissionRequest $request, Course $course, Lesson $lesson, Task $task, Submission $submission): SubmissionResource
    {
        $updated = DB::transaction(function () use ($request, $course, $lesson, $task, $submission): Submission {
            $parent = $this->lockTask($course, $lesson, $task);
            $locked = $parent->submissions()->lockForUpdate()->findOrFail($submission->id);
            $locked->setRelation('task', $parent);
            Gate::authorize('update', $locked);
            abort_if($this->isAutomaticQuiz($parent), 409, 'Automatic quiz grades cannot be manually changed.');
            $locked->grade = $request->integer('grade');
            $locked->status = 'graded';
            $locked->graded_at = now();
            $locked->save();
            if ($parent->type === 'quiz') {
                $enrollment = $course->enrollments()->allowsContent()->where('student_id', $locked->student_id)
                    ->lockForUpdate()->first();
                if ($enrollment) {
                    app(LessonCompletion::class)->sync($enrollment, $parent->lesson);
                }
            }

            return $locked;
        });

        return new SubmissionResource($updated->refresh()->load('task'));
    }

    public function suggestGrade(Course $course, Lesson $lesson, Task $task, Submission $submission, GradingAssistant $assistant): SubmissionResource
    {
        $submission->setRelation('task', $task);
        Gate::authorize('update', $submission);
        $this->ensureNeedsGrading($submission);
        if ($submission->ai_suggested_grade !== null) {
            return new SubmissionResource($submission);
        }

        $suggestion = $assistant->suggest($submission);
        $updated = DB::transaction(function () use ($course, $lesson, $task, $submission, $suggestion): Submission {
            $parent = $this->lockTask($course, $lesson, $task);
            $locked = $parent->submissions()->lockForUpdate()->findOrFail($submission->id);
            $locked->setRelation('task', $parent);
            Gate::authorize('update', $locked);
            $this->ensureNeedsGrading($locked);
            if ($locked->ai_suggested_grade === null) {
                $locked->update($suggestion);
            }

            return $locked;
        });

        return new SubmissionResource($updated);
    }

    private function ensureNeedsGrading(Submission $submission): void
    {
        abort_if(
            $submission->status !== 'submitted' || $submission->grade !== null || $this->isAutomaticQuiz($submission->task),
            409,
            'Grading assistance is available for submissions awaiting manual grading.'
        );
    }

    private function isAutomaticQuiz(Task $task): bool
    {
        return $task->type === 'quiz' && ! empty($task->questions)
            && collect($task->questions)->every(fn (array $question) => $question['type'] === 'multiple_choice');
    }

    private function lockTask(Course $course, Lesson $lesson, Task $task): Task
    {
        $lockedCourse = Course::query()->lockForUpdate()->findOrFail($course->id);
        $lockedLesson = $lockedCourse->lessons()->lockForUpdate()->findOrFail($lesson->id);
        $lockedLesson->setRelation('course', $lockedCourse);
        $lockedTask = $lockedLesson->tasks()->lockForUpdate()->findOrFail($task->id);
        $lockedTask->setRelation('lesson', $lockedLesson);

        return $lockedTask;
    }
}
