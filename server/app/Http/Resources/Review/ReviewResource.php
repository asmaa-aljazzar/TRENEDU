<?php

namespace App\Http\Resources\Review;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ReviewResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'course_id' => $this->course_id,
            'course' => $this->whenLoaded('course', fn () => [
                'title' => $this->course->title,
                'slug' => $this->course->status === 'published' && ! $this->course->trashed()
                    ? $this->course->slug : null,
            ]),
            'rating' => $this->rating,
            'comment' => $this->comment,
            'instructor_rating' => $this->instructor_rating,
            'instructor_comment' => $this->instructor_comment,
            'is_hidden' => $this->is_hidden,
            'is_mine' => $this->student_id === $request->user()->id,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
