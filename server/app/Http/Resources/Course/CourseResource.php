<?php

namespace App\Http\Resources\Course;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CourseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'instructor_id' => $this->instructor_id,
            'category_id' => $this->category_id,
            'title' => $this->title,
            'cover_url' => $this->cover_image ? asset($this->cover_image) : null,
            'slug' => $this->slug,
            'description' => $this->description,
            'language' => $this->language,
            'level' => $this->level,
            'price' => $this->price,
            'currency' => $this->currency,
            'intro_youtube_id' => $this->intro_youtube_id,
            'status' => $this->status,
            'published_at' => $this->published_at?->toISOString(),
            'ai_review_note' => $this->when($request->user()->role === 'admin', $this->ai_review_note),
            'category' => $this->whenLoaded('category', fn () => [
                'id' => $this->category->id, 'name' => $this->category->name, 'slug' => $this->category->slug,
            ]),
            'instructor' => $this->whenLoaded('instructor', fn () => [
                'id' => $this->instructor->id, 'name' => $this->instructor->name,
            ]),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
