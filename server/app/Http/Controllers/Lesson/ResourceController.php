<?php

namespace App\Http\Controllers\Lesson;

use App\Http\Controllers\Controller;
use App\Http\Requests\Lesson\IndexResourceRequest;
use App\Http\Requests\Lesson\StoreResourceRequest;
use App\Http\Requests\Lesson\UpdateResourceRequest;
use App\Http\Resources\Lesson\ResourceResource;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\Resource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class ResourceController extends Controller
{
    public function index(IndexResourceRequest $request, Course $course, Lesson $lesson): AnonymousResourceCollection
    {
        $resources = $lesson->resources()->orderBy('id')
            ->paginate($request->integer('per_page', 15))->withQueryString();

        return ResourceResource::collection($resources);
    }

    public function store(StoreResourceRequest $request, Course $course, Lesson $lesson): JsonResponse
    {
        $resource = DB::transaction(function () use ($request, $course, $lesson): Resource {
            $parent = $this->lockLesson($course, $lesson);
            Gate::authorize('create', [Resource::class, $parent]);

            return $parent->resources()->create($request->safe()->only(['title', 'file_url']));
        });
        $prefix = $request->user()->role === 'admin' ? 'admin' : 'instructor';

        return (new ResourceResource($resource->refresh()))->response()->setStatusCode(201)
            ->header('Location', route($prefix.'.courses.lessons.resources.show', [$course, $lesson, $resource]));
    }

    public function show(Course $course, Lesson $lesson, Resource $resource): ResourceResource
    {
        Gate::authorize('view', $resource);

        return new ResourceResource($resource);
    }

    public function update(UpdateResourceRequest $request, Course $course, Lesson $lesson, Resource $resource): ResourceResource
    {
        $updated = DB::transaction(function () use ($request, $course, $lesson, $resource): Resource {
            $parent = $this->lockLesson($course, $lesson);
            $locked = $parent->resources()->lockForUpdate()->findOrFail($resource->id);
            $locked->setRelation('lesson', $parent);
            Gate::authorize('update', $locked);
            $locked->fill($request->safe()->only(['title', 'file_url']));
            $locked->save();

            return $locked;
        });

        return new ResourceResource($updated->refresh());
    }

    public function destroy(Course $course, Lesson $lesson, Resource $resource): Response
    {
        Gate::authorize('delete', $resource);

        DB::transaction(function () use ($course, $lesson, $resource): void {
            $parent = $this->lockLesson($course, $lesson);
            $locked = $parent->resources()->lockForUpdate()->findOrFail($resource->id);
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
