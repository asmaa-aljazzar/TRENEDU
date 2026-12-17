<?php

namespace App\Http\Controllers\CourseContent;

use App\Http\Controllers\Controller;
use App\Http\Requests\CourseContent\IndexCourseContentRequest;
use App\Http\Requests\CourseContent\ViewCourseContentRequest;
use App\Http\Resources\CourseContent\LearnerLinkResource;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\Resource;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class LearnerResourceController extends Controller
{
    public function index(IndexCourseContentRequest $request, Course $course, Lesson $lesson): AnonymousResourceCollection
    {
        $resources = $lesson->resources()->orderBy('id')
            ->paginate($request->integer('per_page', 15))->withQueryString();

        return LearnerLinkResource::collection($resources);
    }

    public function show(
        ViewCourseContentRequest $request,
        Course $course,
        Lesson $lesson,
        Resource $resource
    ): LearnerLinkResource {
        return new LearnerLinkResource($resource);
    }
}
