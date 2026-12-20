<?php

namespace App\Http\Controllers\Lesson;

use App\Http\Controllers\Controller;
use App\Http\Requests\Lesson\GenerateQuizRequest;
use App\Http\Requests\Lesson\IndexTaskRequest;
use App\Http\Requests\Lesson\StoreTaskRequest;
use App\Http\Requests\Lesson\UpdateTaskRequest;
use App\Http\Resources\Lesson\TaskResource;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\Task;
use App\Services\LearningAi\QuizGenerator;
use App\Services\LearningAi\QuizSourceFile;
use App\Services\Subscription\InstructorPremium;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class TaskController extends Controller
{
    public function index(IndexTaskRequest $request, Course $course, Lesson $lesson): AnonymousResourceCollection
    {
        $tasks = $lesson->tasks()->orderBy('id')
            ->paginate($request->integer('per_page', 15))->withQueryString();

        return TaskResource::collection($tasks);
    }

    public function store(StoreTaskRequest $request, Course $course, Lesson $lesson): JsonResponse
    {
        $task = DB::transaction(function () use ($request, $course, $lesson): Task {
            $parent = $this->lockLesson($course, $lesson);
            Gate::authorize('create', [Task::class, $parent]);

            return $parent->tasks()->create($request->safe()->only(['title', 'type', 'instructions', 'questions', 'due_at', 'pass_score']));
        });
        return $this->createdResponse($request->user()->role, $course, $lesson, $task);
    }

    public function generate(GenerateQuizRequest $request, Course $course, Lesson $lesson, QuizGenerator $generator, QuizSourceFile $files, InstructorPremium $premium): JsonResponse
    {
        $preview = $request->boolean('preview');
        abort_unless($preview || in_array($course->status, ['draft', 'rejected'], true), 409, 'Preview the generated questions before saving them.');
        $source = $request->validated('source_text');
        $slides = $request->file('slides');
        $titleOnly = $preview && $source === null && $slides === null && ! $request->has('question_count');
        $text = $titleOnly ? '' : trim((string) ($source ?? $lesson->content));
        [$text, $attachment] = $slides ? $files->read($slides) : [$text, null];
        if ((! $preview && $text === '' && $attachment === null) || mb_strlen($text) > 12000) {
            throw ValidationException::withMessages(['source_text' => 'Provide between 1 and 12,000 characters of lesson text.']);
        }
        $questions = $premium->generate($request->user(), fn () => $generator->generate($text, $course->language, $request->integer('question_count', 5),
            $request->validated('title'), $lesson->title, $course->title,
            $preview && ! $titleOnly && $source === null && ! $slides, $attachment));

        if ($preview) {
            return response()->json(['data' => ['title' => $request->validated('title'), 'questions' => $questions]]);
        }

        $task = DB::transaction(function () use ($request, $course, $lesson, $source, $questions): Task {
            $parent = $this->lockLesson($course, $lesson);
            Gate::authorize('create', [Task::class, $parent]);
            abort_unless(in_array($parent->course->status, ['draft', 'rejected'], true), 409, 'The course is no longer editable and unpublished.');
            abort_if(
                $parent->course->language !== $course->language || ($source === null && $parent->content !== $lesson->content),
                409,
                'The source lesson changed. Generate the quiz again.'
            );

            return $parent->tasks()->create([
                ...$request->safe()->only(['title', 'due_at', 'pass_score']),
                'type' => 'quiz', 'questions' => $questions, 'is_ai_generated' => true,
            ]);
        });

        return $this->createdResponse($request->user()->role, $course, $lesson, $task);
    }

    private function createdResponse(string $role, Course $course, Lesson $lesson, Task $task): JsonResponse
    {
        $prefix = $role === 'admin' ? 'admin' : 'instructor';

        return (new TaskResource($task->refresh()))->response()->setStatusCode(201)
            ->header('Location', route($prefix.'.courses.lessons.tasks.show', [$course, $lesson, $task]));
    }

    public function show(Course $course, Lesson $lesson, Task $task): TaskResource
    {
        Gate::authorize('view', $task);

        return new TaskResource($task);
    }

    public function update(UpdateTaskRequest $request, Course $course, Lesson $lesson, Task $task): TaskResource
    {
        $updated = DB::transaction(function () use ($request, $course, $lesson, $task): Task {
            $parent = $this->lockLesson($course, $lesson);
            $locked = $parent->tasks()->lockForUpdate()->findOrFail($task->id);
            $locked->setRelation('lesson', $parent);
            Gate::authorize('update', $locked);
            abort_if($locked->submissions()->exists(), 409, 'Tasks with submissions cannot be edited.');
            $locked->fill($request->safe()->only(['title', 'type', 'instructions', 'questions', 'due_at', 'pass_score']));
            $locked->save();

            return $locked;
        });

        return new TaskResource($updated->refresh());
    }

    public function destroy(Course $course, Lesson $lesson, Task $task): Response
    {
        Gate::authorize('delete', $task);

        DB::transaction(function () use ($course, $lesson, $task): void {
            $parent = $this->lockLesson($course, $lesson);
            $locked = $parent->tasks()->lockForUpdate()->findOrFail($task->id);
            $locked->setRelation('lesson', $parent);
            Gate::authorize('delete', $locked);
            $locked->delete();
        });

        return response()->noContent();
    }

    private function lockLesson(Course $course, Lesson $lesson): Lesson
    {
        $lockedCourse = Course::query()->lockForUpdate()->findOrFail($course->id);
        $lockedLesson = $lockedCourse->lessons()->lockForUpdate()->findOrFail($lesson->id);
        $lockedLesson->setRelation('course', $lockedCourse);

        return $lockedLesson;
    }
}
