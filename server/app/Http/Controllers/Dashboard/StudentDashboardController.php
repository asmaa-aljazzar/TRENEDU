<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Http\Requests\Dashboard\ShowStudentDashboardRequest;
use App\Http\Resources\Dashboard\StudentDashboardResource;
use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\LessonProgress;
use App\Models\Task;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

class StudentDashboardController extends Controller
{
    public function show(ShowStudentDashboardRequest $request): StudentDashboardResource
    {
        $learnerId = $request->user()->id;
        $courseLimit = $request->integer('course_limit', 10);
        $taskLimit = $request->integer('task_limit', 10);
        $asOf = now()->toImmutable();
        $through = $asOf->addDays($request->integer('due_within_days', 14));

        $enrollments = Enrollment::query()->where('student_id', $learnerId)->allowsContent()
            ->whereHas('course', fn (Builder $course) => $course->withoutTrashed()
                ->where('status', 'published')->where('instructor_id', '<>', $learnerId));

        $courses = $this->withProgress(clone $enrollments)->with('course:id,title,slug')
            ->orderByDesc('enrolled_at')->orderByDesc('id')->limit($courseLimit)->get();

        $progressTotals = DB::query()->fromSub($this->withProgress(clone $enrollments), 'course_progress')
            ->selectRaw('SUM(total_lessons) as lessons, SUM(completed_lessons) as completed_lessons')
            ->selectRaw("SUM(CASE WHEN status = 'completed' OR (total_lessons > 0 AND completed_lessons = total_lessons) THEN 1 ELSE 0 END) as completed_courses")
            ->first();

        $activityStart = $asOf->startOfDay()->subDays(6);
        $activity = LessonProgress::query()
            ->whereIn('enrollment_id', (clone $enrollments)->select('enrollments.id'))
            ->whereBetween('completed_at', [$activityStart, $asOf])
            ->whereHas('lesson', fn (Builder $lesson) => $lesson->withoutTrashed()
                ->where('lessons.course_id', Enrollment::query()->select('course_id')
                    ->whereColumn('enrollments.id', 'lesson_progress.enrollment_id')))
            ->selectRaw('DATE(completed_at) as day, COUNT(*) as lessons')
            ->groupByRaw('DATE(completed_at)')->pluck('lessons', 'day');
        $days = [];
        for ($day = $activityStart; $day <= $asOf; $day = $day->addDay()) {
            $date = $day->toDateString();
            $days[] = ['date' => $date, 'completed_lessons' => (int) $activity->get($date, 0)];
        }
        $courseIds = (clone $enrollments)->select('enrollments.course_id');
        $upcoming = Task::query()->whereBetween('due_at', [$asOf, $through])
            ->whereHas('lesson', fn (Builder $lesson) => $lesson->withoutTrashed()->whereIn('course_id', $courseIds))
            ->whereDoesntHave('submissions', fn (Builder $submissions) => $submissions->where('student_id', $learnerId));

        $tasks = (clone $upcoming)->with(['lesson:id,course_id,title', 'lesson.course:id,title'])
            ->orderBy('due_at')->orderBy('id')->limit($taskLimit)->get(['id', 'lesson_id', 'title', 'type', 'due_at']);

        $assignments = Task::query()->where('type', 'assignment')
            ->whereHas('lesson', fn (Builder $lesson) => $lesson->withoutTrashed()->whereIn('course_id', $courseIds));
        $assignmentTotal = (clone $assignments)->count();
        $submitted = (clone $assignments)->whereHas('submissions',
            fn (Builder $submission) => $submission->where('student_id', $learnerId))->count();
        $graded = (clone $assignments)->whereHas('submissions',
            fn (Builder $submission) => $submission->where('student_id', $learnerId)->where('status', 'graded'))->count();
        $nextQuiz = (clone $upcoming)->where('type', 'quiz')->orderBy('due_at')->first(['id', 'due_at']);
        return (new StudentDashboardResource(['courses' => $courses, 'tasks' => $tasks]))->additional([
            'meta' => [
                'enrolled_courses_total' => $enrollments->count(),
                'completed_courses_total' => (int) $progressTotals->completed_courses,
                'lesson_progress' => [
                    'total' => (int) $progressTotals->lessons,
                    'completed' => (int) $progressTotals->completed_lessons,
                ],
                'assignment_counts' => [
                    'total' => $assignmentTotal,
                    'graded' => $graded,
                    'in_review' => $submitted - $graded,
                    'remaining' => $assignmentTotal - $submitted,
                ],
                'learning_activity' => $days,
                'next_quiz_due_at' => $nextQuiz?->due_at?->toISOString(),
                'upcoming_tasks_total' => $upcoming->count(),
                'course_limit' => $courseLimit,
                'task_limit' => $taskLimit,
                'as_of' => $asOf->toISOString(),
                'upcoming_through' => $through->toISOString(),
            ],
        ]);
    }

    private function withProgress(Builder $enrollments): Builder
    {
        return $enrollments->select('enrollments.*')
            ->addSelect([
                'total_lessons' => Lesson::query()->selectRaw('count(*)')
                    ->whereColumn('lessons.course_id', 'enrollments.course_id'),
            ])
            ->withCount([
                'lessonProgress as completed_lessons' => fn (Builder $progress) => $progress
                    ->whereNotNull('completed_at')
                    ->whereHas('lesson', fn (Builder $lesson) => $lesson->withoutTrashed()
                        ->whereColumn('lessons.course_id', 'enrollments.course_id')),
            ]);
    }
}
