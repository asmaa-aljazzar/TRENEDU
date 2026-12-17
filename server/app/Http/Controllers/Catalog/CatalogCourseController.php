<?php

namespace App\Http\Controllers\Catalog;

use App\Http\Controllers\Controller;
use App\Http\Requests\Catalog\IndexCatalogCourseRequest;
use App\Http\Resources\Catalog\CatalogCourseResource;
use App\Models\Course;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Str;

class CatalogCourseController extends Controller
{
    public function index(IndexCatalogCourseRequest $request): AnonymousResourceCollection
    {
        $courses = $this->publishedCourses();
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
                ->orWhereRaw("LOWER(description) LIKE ? ESCAPE '!'", [$pattern]));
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

    public function show(string $slug): CatalogCourseResource
    {
        return new CatalogCourseResource($this->publishedCourses()->where('slug', $slug)->firstOrFail());
    }

    private function publishedCourses(): Builder
    {
        return Course::query()->where('status', 'published')->with([
            'category:id,name,slug',
            'instructor' => fn ($instructor) => $instructor->select('id', 'name')->withoutTrashed(),
        ]);
    }
}
