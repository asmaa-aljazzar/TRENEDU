<?php

namespace App\Http\Controllers\CourseContent;

use App\Http\Controllers\Controller;
use App\Http\Requests\CourseContent\IndexCourseContentRequest;
use App\Http\Requests\CourseContent\ViewCourseContentRequest;
use App\Http\Resources\CourseContent\LearnerLessonResource;
use App\Models\Course;
use App\Models\Lesson;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class LearnerLessonController extends Controller
{
    public function index(IndexCourseContentRequest $request, Course $course): AnonymousResourceCollection
    {
        $lessons = $course->lessons()->withCount('resources')->orderBy('position')->orderBy('id')
            ->paginate($request->integer('per_page', 15))->withQueryString();

        return LearnerLessonResource::collection($lessons);
    }

    public function show(ViewCourseContentRequest $request, Course $course, Lesson $lesson): LearnerLessonResource
    {
        return new LearnerLessonResource($lesson->loadCount('resources'));
    }
}
