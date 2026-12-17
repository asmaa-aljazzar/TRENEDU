<?php

namespace App\Http\Controllers\CourseContent;

use App\Http\Controllers\Controller;
use App\Http\Requests\CourseContent\IndexCourseContentRequest;
use App\Http\Requests\CourseContent\ViewCourseContentRequest;
use App\Http\Resources\CourseContent\LearnerTaskResource;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\Task;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class LearnerTaskController extends Controller
{
    public function index(IndexCourseContentRequest $request, Course $course, Lesson $lesson): AnonymousResourceCollection
    {
        $tasks = $lesson->tasks()->orderBy('id')
            ->paginate($request->integer('per_page', 15))->withQueryString();

        return LearnerTaskResource::collection($tasks);
    }

    public function show(ViewCourseContentRequest $request, Course $course, Lesson $lesson, Task $task): LearnerTaskResource
    {
        return new LearnerTaskResource($task);
    }
}
