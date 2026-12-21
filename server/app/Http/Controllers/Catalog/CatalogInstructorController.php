<?php

namespace App\Http\Controllers\Catalog;

use App\Http\Controllers\Controller;
use App\Http\Resources\Catalog\CatalogInstructorResource;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CatalogInstructorController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate([
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
        ]);

        return CatalogInstructorResource::collection($this->publicInstructors()
            ->orderByDesc('published_courses_count')->orderBy('name')->orderBy('id')
            ->paginate($request->integer('per_page', 15))->withQueryString());
    }

    public function show(int $instructor): CatalogInstructorResource
    {
        return new CatalogInstructorResource($this->publicInstructors()
            ->with([
                'instructorProfile:user_id,headline,bio',
                'publicCourseReviews' => fn ($reviews) => $reviews
                    ->with(['student:id,name', 'course:id,title,slug'])
                    ->latest('reviews.created_at')->orderByDesc('reviews.id')->limit(6),
            ])
            ->withCount('publicCourseReviews as review_count')
            ->withAvg('publicCourseReviews as average_rating', 'rating')
            ->withAvg('publicCourseReviews as instructor_rating', 'instructor_rating')
            ->findOrFail($instructor));
    }

    private function publicInstructors(): Builder
    {
        return User::query()->select('id', 'name', 'avatar')->where('role', 'instructor')->where('status', 'active')
            ->whereHas('instructorProfile', fn (Builder $profile) => $profile->where('approval_status', 'approved'))
            ->withCount(['courses as published_courses_count' => fn (Builder $courses) => $courses->where('status', 'published')]);
    }
}
