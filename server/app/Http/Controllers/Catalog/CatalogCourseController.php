<?php

namespace App\Http\Controllers\Catalog;

use App\Http\Controllers\Controller;
use App\Http\Requests\Catalog\IndexCatalogCourseRequest;
use App\Http\Requests\Catalog\RecommendCoursesRequest;
use App\Http\Resources\Catalog\CatalogCourseResource;
use App\Models\Category;
use App\Models\Course;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Str;

class CatalogCourseController extends Controller
{
    public function index(IndexCatalogCourseRequest $request): AnonymousResourceCollection
    {
        $courses = $this->publishedCourses()->withCount('lessons');
        $filters = $request->validated();

        foreach ($request->safe()->only(['category_id', 'language', 'level']) as $field => $value) {
            $courses->where($field, $value);
        }

        if (isset($filters['instructor_id'])) {
            $courses->whereHas('instructor', fn (Builder $instructor) => $instructor->withoutTrashed()
                ->whereKey($filters['instructor_id']));
        }

        if (isset($filters['search'])) {
            $pattern = '%'.strtr(Str::lower($filters['search']), ['!' => '!!', '%' => '!%', '_' => '!_']).'%';
            $courses->where(fn (Builder $query) => $query->whereRaw("LOWER(title) LIKE ? ESCAPE '!'", [$pattern])
                ->orWhereRaw("LOWER(description) LIKE ? ESCAPE '!'", [$pattern])
                ->orWhereHas('category', fn (Builder $category) => $category->whereRaw("LOWER(name) LIKE ? ESCAPE '!'", [$pattern]))
                ->orWhereHas('instructor', fn (Builder $instructor) => $instructor->withoutTrashed()
                    ->whereRaw("LOWER(name) LIKE ? ESCAPE '!'", [$pattern])));
        }

        if (isset($filters['pricing'])) {
            $courses->where('price', $filters['pricing'] === 'free' ? '=' : '>', 0);
        }
        if (isset($filters['min_price'])) {
            $courses->where('price', '>=', $filters['min_price']);
        }
        if (isset($filters['max_price'])) {
            $courses->where('price', '<=', $filters['max_price']);
        }

        match ($filters['sort'] ?? 'newest') {
            'price_asc' => $courses->orderBy('price'),
            'price_desc' => $courses->orderByDesc('price'),
            default => $courses->orderByDesc('published_at'),
        };
        $courses->orderByDesc('id');

        return CatalogCourseResource::collection(
            $courses->paginate($request->integer('per_page', 15))->withQueryString()
        );
    }

    public function categories(): JsonResponse
    {
        $categories = Category::query()->whereHas('courses', fn (Builder $course) => $course->where('status', 'published'))
            ->orderBy('name')->orderBy('id')->get(['id', 'name', 'slug']);

        return response()->json(['data' => $categories]);
    }

    public function recommend(RecommendCoursesRequest $request): AnonymousResourceCollection
    {
        $learner = $request->user();
        $history = Course::query()->where('status', 'published')->whereHas(
            'enrollments',
            fn (Builder $query) => $query->where('student_id', $learner->id)->allowsContent()
        );
        $categories = (clone $history)->whereNotNull('category_id')->select('category_id');
        $languages = $history->select('language');
        $courses = $this->publishedCourses()->where('instructor_id', '<>', $learner->id)
            ->whereHas('instructor', fn (Builder $query) => $query->withoutTrashed()->where('status', 'active'))
            ->whereDoesntHave('enrollments', fn (Builder $query) => $query->where('student_id', $learner->id))
            ->withCount(['lessons', 'enrollments as popularity' => fn (Builder $query) => $query->allowsContent()]);

        $courses->orderByRaw('CASE WHEN category_id IN ('.$categories->toSql().') THEN 1 ELSE 0 END DESC', $categories->getBindings())
            ->orderByRaw(
                'CASE WHEN language = ? THEN 2 WHEN language IN ('.$languages->toSql().') THEN 1 ELSE 0 END DESC',
                [$learner->locale, ...$languages->getBindings()]
            )
            ->orderByDesc('popularity')->orderByDesc('published_at')->orderByDesc('id');

        return CatalogCourseResource::collection($courses->limit($request->integer('limit', 10))->get());
    }

    public function show(string $slug): CatalogCourseResource
    {
        $course = $this->publishedCourses()->where('slug', $slug)
            ->withCount('lessons')
            ->with(['lessons' => fn ($lessons) => $lessons
                ->select('id', 'course_id', 'title', 'position', 'youtube_id', 'content', 'estimated_minutes')
                ->withCount('resources')->orderBy('position')->orderBy('id')])
            ->firstOrFail();

        return new CatalogCourseResource($course);
    }

    private function publishedCourses(): Builder
    {
        return Course::query()->where('status', 'published')->with([
            'category:id,name,slug',
            'instructor' => fn ($instructor) => $instructor->select('id', 'name', 'role', 'status')->withoutTrashed()
                ->withExists(['instructorProfile as has_approved_profile' => fn (Builder $profile) => $profile->where('approval_status', 'approved')]),
        ]);
    }
}
