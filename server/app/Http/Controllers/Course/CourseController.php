<?php

namespace App\Http\Controllers\Course;

use App\Http\Controllers\Controller;
use App\Http\Requests\Course\IndexCourseRequest;
use App\Http\Requests\Course\StoreCourseRequest;
use App\Http\Requests\Course\UpdateCourseRequest;
use App\Http\Resources\Course\CourseResource;
use App\Models\Category;
use App\Models\Course;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;

class CourseController extends Controller
{
    public function categories(): JsonResponse
    {
        return response()->json([
            'data' => Category::query()->orderBy('name')->orderBy('id')->get(['id', 'name']),
        ]);
    }

    public function index(IndexCourseRequest $request): AnonymousResourceCollection
    {
        $query = Course::query()->with(['category', 'instructor'])->orderBy('id');

        if ($request->user()->role !== 'admin') {
            $query->where('instructor_id', $request->user()->id);
        }

        foreach ($request->safe()->only(['status', 'category_id']) as $field => $value) {
            $query->where($field, $value);
        }

        return CourseResource::collection($query->paginate($request->integer('per_page', 15))->withQueryString());
    }

    public function store(StoreCourseRequest $request): JsonResponse
    {
        $course = new Course($request->safe()->except('cover_image'));
        $course->instructor_id = $request->user()->role === 'admin'
            ? $request->integer('instructor_id') : $request->user()->id;
        $course->status = 'draft';
        $path = $request->file('cover_image')?->store('course-covers', 'public');
        abort_if($path === false, 500, 'Could not store course cover.');
        if ($path) {
            $course->cover_image = 'storage/'.$path;
        }
        try {
            $course->saveOrFail();
        } catch (\Throwable $error) {
            if ($path) {
                Storage::disk('public')->delete($path);
            }
            throw $error;
        }
        $course->refresh()->load(['category', 'instructor']);
        $route = $request->user()->role === 'admin' ? 'admin.courses.show' : 'instructor.courses.show';

        return (new CourseResource($course))->response()->setStatusCode(201)
            ->header('Location', route($route, $course));
    }

    public function show(Course $course): CourseResource
    {
        Gate::authorize('view', $course);

        return new CourseResource($course->load(['category', 'instructor']));
    }

    public function update(UpdateCourseRequest $request, Course $course): CourseResource
    {
        $newCover = null;
        $oldCover = null;
        try {
            DB::transaction(function () use ($request, $course, &$newCover, &$oldCover): void {
                $locked = Course::query()->lockForUpdate()->findOrFail($course->id);
                Gate::authorize('editDetails', $locked);
                $data = $request->safe()->except('cover_image');
                if (array_intersect_key($data, array_flip(['status', 'slug', 'price', 'currency']))) {
                    Gate::authorize('update', $locked);
                }
                $locked->fill($data);

                if ($request->hasFile('cover_image')) {
                    $path = $request->file('cover_image')->store('course-covers', 'public');
                    abort_if($path === false, 500, 'Could not store course cover.');
                    $newCover = $path;
                    $oldCover = $locked->cover_image;
                    $locked->cover_image = 'storage/'.$path;
                }

                if ($locked->isDirty('status') && $locked->status === 'published' && $locked->published_at === null) {
                    $locked->published_at = now();
                }
                $locked->save();
            });
        } catch (\Throwable $error) {
            if ($newCover) {
                Storage::disk('public')->delete($newCover);
            }
            throw $error;
        }
        if ($oldCover && str_starts_with($oldCover, 'storage/course-covers/')) {
            Storage::disk('public')->delete(substr($oldCover, strlen('storage/')));
        }

        return new CourseResource($course->refresh()->load(['category', 'instructor']));
    }

    public function destroy(Course $course): Response
    {
        Gate::authorize('delete', $course);

        DB::transaction(function () use ($course): void {
            $locked = Course::query()->lockForUpdate()->findOrFail($course->id);
            Gate::authorize('delete', $locked);
            $locked->status = 'archived';
            $locked->save();
            $locked->delete();
        });

        return response()->noContent();
    }
}
