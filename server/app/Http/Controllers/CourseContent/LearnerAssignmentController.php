<?php

namespace App\Http\Controllers\CourseContent;

use App\Http\Controllers\Controller;
use App\Http\Resources\Dashboard\DashboardTaskResource;
use App\Models\Enrollment;
use App\Models\Task;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class LearnerAssignmentController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('learn', Enrollment::class);
        $filters = $request->validate([
            'course' => ['sometimes', 'integer', 'min:1'],
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
        ]);
        $learnerId = $request->user()->id;

        $courses = Enrollment::query()->where('student_id', $learnerId)->allowsContent()
            ->whereHas('course', fn (Builder $course) => $course->withoutTrashed()
                ->where('status', 'published')->where('instructor_id', '<>', $learnerId));
        if (isset($filters['course'])) {
            $courses->where('course_id', $filters['course']);
        }

        $assignments = Task::query()->where('type', 'assignment')
            ->whereHas('lesson', fn (Builder $lesson) => $lesson->withoutTrashed()
                ->whereIn('course_id', $courses->select('course_id')))
            ->with(['lesson:id,course_id,title', 'lesson.course:id,title'])
            ->orderByRaw('CASE WHEN due_at IS NULL THEN 1 ELSE 0 END')
            ->orderBy('due_at')->orderBy('id')
            ->paginate($filters['per_page'] ?? 15, ['id', 'lesson_id', 'title', 'type', 'due_at'])
            ->withQueryString();

        return DashboardTaskResource::collection($assignments);
    }
}
