<?php

namespace App\Http\Controllers\Lesson;

use App\Http\Controllers\Controller;
use App\Http\Requests\Lesson\IndexLessonRequest;
use App\Http\Requests\Lesson\StoreLessonRequest;
use App\Http\Requests\Lesson\UpdateLessonRequest;
use App\Http\Resources\Lesson\LessonResource;
use App\Models\Course;
use App\Models\Lesson;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class LessonController extends Controller
{
    public function index(IndexLessonRequest $request, Course $course): AnonymousResourceCollection
    {
        $lessons = $course->lessons()->orderBy('position')->orderBy('id')
            ->paginate($request->integer('per_page', 15))->withQueryString();

        return LessonResource::collection($lessons);
    }

    public function store(StoreLessonRequest $request, Course $course): JsonResponse
    {
        $lesson = DB::transaction(function () use ($request, $course): Lesson {
            $parent = Course::query()->lockForUpdate()->findOrFail($course->id);
            Gate::authorize('create', [Lesson::class, $parent]);
            $fields = $request->safe()->only(['title', 'position', 'youtube_id', 'content', 'estimated_minutes']);
            $fields['position'] = isset($fields['position'])
                ? (int) $fields['position']
                : $this->nextPosition($parent);
            $this->ensurePositionAvailable($parent, $fields['position']);

            return $parent->lessons()->create($fields);
        });
        $prefix = $request->user()->role === 'admin' ? 'admin' : 'instructor';

        return (new LessonResource($lesson->refresh()))->response()->setStatusCode(201)
            ->header('Location', route($prefix.'.courses.lessons.show', [$course, $lesson]));
    }

    public function show(Course $course, Lesson $lesson): LessonResource
    {
        Gate::authorize('view', $lesson);

        return new LessonResource($lesson);
    }

    public function update(UpdateLessonRequest $request, Course $course, Lesson $lesson): LessonResource
    {
        $updated = DB::transaction(function () use ($request, $course, $lesson): Lesson {
            $parent = Course::query()->lockForUpdate()->findOrFail($course->id);
            $locked = $parent->lessons()->lockForUpdate()->findOrFail($lesson->id);
            $locked->setRelation('course', $parent);
            Gate::authorize('editDetails', $locked);
            $fields = $request->safe()->only(['title', 'position', 'youtube_id', 'content', 'estimated_minutes']);
            if (array_key_exists('position', $fields) || array_key_exists('estimated_minutes', $fields)) {
                Gate::authorize('update', $locked);
            }
            $locked->fill($fields);
            $this->ensurePositionAvailable($parent, $locked->position, $locked);
            $locked->save();

            return $locked;
        });

        return new LessonResource($updated->refresh());
    }

    public function destroy(Course $course, Lesson $lesson): Response
    {
        Gate::authorize('delete', $lesson);

        DB::transaction(function () use ($course, $lesson): void {
            $parent = Course::query()->lockForUpdate()->findOrFail($course->id);
            $locked = $parent->lessons()->lockForUpdate()->findOrFail($lesson->id);
            $locked->setRelation('course', $parent);
            Gate::authorize('delete', $locked);
            $locked->delete();
        });

        return response()->noContent();
    }

    private function nextPosition(Course $course): int
    {
        $lastPosition = (int) $course->lessons()->withTrashed()->max('position');
        if ($lastPosition === 4294967295) {
            throw ValidationException::withMessages(['position' => ['Choose an unused position to add this lesson.']]);
        }

        return $lastPosition + 1;
    }

    private function ensurePositionAvailable(Course $course, int $position, ?Lesson $lesson = null): void
    {
        $query = $course->lessons()->withTrashed()->where('position', $position);

        if ($lesson !== null) {
            $query->where('id', '!=', $lesson->id);
        }

        if ($query->exists()) {
            throw ValidationException::withMessages(['position' => ['This position is already used in this course.']]);
        }
    }
}
