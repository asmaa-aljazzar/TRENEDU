<?php

namespace App\Http\Controllers\Progress;

use App\Http\Controllers\Controller;
use App\Http\Requests\Progress\IndexProgressRequest;
use App\Http\Requests\Progress\UpdateProgressRequest;
use App\Http\Resources\Progress\LessonProgressResource;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\LessonProgress;
use App\Services\LessonCompletion;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class LessonProgressController extends Controller
{
    public function certificate(Request $request, Course $course): JsonResponse
    {
        Gate::authorize('learn', [LessonProgress::class, $course]);
        $enrollment = $course->enrollments()->allowsContent()->where('student_id', $request->user()->id)
            ->withLessonProgressCounts()->firstOrFail();
        abort_unless($enrollment->total_lessons > 0 && $enrollment->completed_lessons == $enrollment->total_lessons,
            403, 'Complete all lessons to unlock this certificate.');

        return response()->json(['data' => [
            'student' => $request->user()->name,
            'course' => $course->title,
        ]]);
    }

    public function mine(IndexProgressRequest $request, Course $course): AnonymousResourceCollection
    {
        $enrollment = $course->enrollments()->where('student_id', $request->user()->id)->firstOrFail();

        return $this->listing($request, $course, $enrollment);
    }

    public function index(IndexProgressRequest $request, Course $course, Enrollment $enrollment): AnonymousResourceCollection
    {
        return $this->listing($request, $course, $enrollment);
    }

    public function show(Request $request, Course $course, Lesson $lesson): LessonProgressResource
    {
        Gate::authorize('learn', [LessonProgress::class, $course]);
        $enrollment = $course->enrollments()->where('student_id', $request->user()->id)->firstOrFail();
        $progress = $enrollment->lessonProgress()->where('lesson_id', $lesson->id)->first()
            ?? new LessonProgress(['enrollment_id' => $enrollment->id, 'lesson_id' => $lesson->id]);

        return new LessonProgressResource($progress);
    }

    public function update(UpdateProgressRequest $request, Course $course, Lesson $lesson): JsonResponse
    {
        [$progress, $created] = DB::transaction(function () use ($request, $course, $lesson): array {
            $parent = Course::query()->lockForUpdate()->findOrFail($course->id);
            $lockedLesson = $parent->lessons()->lockForUpdate()->findOrFail($lesson->id);
            $enrollment = $parent->enrollments()->where('student_id', $request->user()->id)->lockForUpdate()->first();
            Gate::authorize('learn', [LessonProgress::class, $parent]);
            $progress = app(LessonCompletion::class)->sync($enrollment, $lockedLesson, $request->validated());

            return [$progress, $progress->wasRecentlyCreated];
        });

        return (new LessonProgressResource($progress))->response()->setStatusCode($created ? 201 : 200)
            ->header('Location', route('student.courses.lessons.progress.show', [$course, $lesson]));
    }

    private function progressQuery(Enrollment $enrollment): HasMany
    {
        return $enrollment->lessonProgress()->whereHas('lesson', fn ($query) => $query
            ->where('course_id', $enrollment->course_id)->whereNull('lessons.deleted_at'));
    }

    private function listing(IndexProgressRequest $request, Course $course, Enrollment $enrollment): AnonymousResourceCollection
    {
        $total = $course->lessons()->count();
        $completed = $this->progressQuery($enrollment)->whereNotNull('completed_at')->count();

        return LessonProgressResource::collection($this->progressQuery($enrollment)->orderBy('lesson_id')
            ->paginate($request->integer('per_page', 15))->withQueryString())->additional([
                'summary' => [
                    'enrollment_id' => $enrollment->id,
                    'total_lessons' => $total,
                    'completed_lessons' => $completed,
                    'completion_percentage' => $total === 0 ? 0 : (int) round(100 * $completed / $total),
                ],
            ]);
    }
}
