<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Http\Requests\Dashboard\ShowStudentDashboardRequest;
use App\Http\Resources\Dashboard\StudentDashboardResource;
use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\Task;
use Illuminate\Database\Eloquent\Builder;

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

        $courseIds = (clone $enrollments)->select('enrollments.course_id');
        $upcoming = Task::query()->whereBetween('due_at', [$asOf, $through])
            ->whereHas('lesson', fn (Builder $lesson) => $lesson->withoutTrashed()->whereIn('course_id', $courseIds))
            ->whereDoesntHave('submissions', fn (Builder $submissions) => $submissions->where('student_id', $learnerId));

        $tasks = (clone $upcoming)->with(['lesson:id,course_id,title', 'lesson.course:id,title'])
            ->orderBy('due_at')->orderBy('id')->limit($taskLimit)->get(['id', 'lesson_id', 'title', 'type', 'due_at']);

        return (new StudentDashboardResource(['courses' => $courses, 'tasks' => $tasks]))->additional([
            'meta' => [
                'enrolled_courses_total' => $enrollments->count(),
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
