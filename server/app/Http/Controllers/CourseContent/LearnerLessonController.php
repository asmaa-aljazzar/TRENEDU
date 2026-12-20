<?php

namespace App\Http\Controllers\CourseContent;

use App\Http\Controllers\Controller;
use App\Http\Requests\CourseContent\IndexCourseContentRequest;
use App\Http\Requests\CourseContent\ViewCourseContentRequest;
use App\Http\Resources\CourseContent\LearnerLessonResource;
use App\Models\Course;
use App\Models\Lesson;
use Illuminate\Http\Response;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class LearnerLessonController extends Controller
{
    public function index(IndexCourseContentRequest $request, Course $course): AnonymousResourceCollection
    {
        $enrollment = $course->enrollments()->allowsContent()
            ->where('student_id', $request->user()->id)->firstOrFail();
        $lessons = $course->lessons()->withCount('resources')
            ->withExists(['lessonProgress as is_completed' => fn ($progress) => $progress
                ->where('enrollment_id', $enrollment->id)->whereNotNull('completed_at')])
            ->selectRaw('CASE WHEN lessons.id = ? THEN 1 ELSE 0 END as is_last_viewed', [$enrollment->last_viewed_lesson_id])
            ->orderBy('position')->orderBy('id')
            ->paginate($request->integer('per_page', 15))->withQueryString();

        return LearnerLessonResource::collection($lessons);
    }

    public function show(ViewCourseContentRequest $request, Course $course, Lesson $lesson): LearnerLessonResource
    {
        return new LearnerLessonResource($lesson->loadCount('resources'));
    }

    public function visit(ViewCourseContentRequest $request, Course $course, Lesson $lesson): Response
    {
        $course->enrollments()->allowsContent()->where('student_id', $request->user()->id)
            ->update(['last_viewed_lesson_id' => $lesson->id]);

        return response()->noContent();
    }
}
