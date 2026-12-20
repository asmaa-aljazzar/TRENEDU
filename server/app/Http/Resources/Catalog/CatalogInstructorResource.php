<?php

namespace App\Http\Resources\Catalog;

use App\Models\Review;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Str;

class CatalogInstructorResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'avatar_url' => $this->avatar ? asset($this->avatar) : null,
            'published_courses_count' => $this->published_courses_count,
            'headline' => $this->whenLoaded('instructorProfile', fn () => $this->instructorProfile->headline),
            'bio' => $this->whenLoaded('instructorProfile', fn () => $this->instructorProfile->bio),
            'review_count' => $this->whenHas('review_count', fn ($count) => (int) $count),
            'instructor_rating' => $this->whenHas('instructor_rating', fn ($rating) => $rating === null ? null : round((float) $rating, 1)),
            'average_rating' => $this->whenHas('average_rating', fn ($rating) => $rating === null ? null : round((float) $rating, 1)),
            'recent_reviews' => $this->whenLoaded('publicCourseReviews', fn () => $this->publicCourseReviews->map(
                fn (Review $review) => [
                    'id' => $review->id,
                    'author' => Str::of($review->student->name)->squish()->before(' ')->toString(),
                    'rating' => $review->rating,
                    'comment' => $review->comment,
                    'instructor_rating' => $review->instructor_rating,
                    'instructor_comment' => $review->instructor_comment,
                    'created_at' => $review->created_at?->toISOString(),
                    'course' => ['title' => $review->course->title, 'slug' => $review->course->slug],
                ],
            )),
        ];
    }
}
