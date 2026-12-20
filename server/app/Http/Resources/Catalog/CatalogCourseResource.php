<?php

namespace App\Http\Resources\Catalog;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Str;

class CatalogCourseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $detail = $request->routeIs('catalog.courses.show');

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'title' => $this->title,
            'cover_url' => $this->cover_image ? asset($this->cover_image) : null,
            'lessons_count' => $this->whenCounted('lessons'),
            'lesson_preview' => $this->when($detail, fn () => $this->whenLoaded('lessons', fn () => $this->lessons
                ->map(fn ($lesson) => [
                    'title' => $lesson->title,
                    'position' => $lesson->position,
                    'study_minutes' => $lesson->studyMinutes(),
                    'has_video' => filled($lesson->youtube_id),
                    'resources_count' => (int) $lesson->resources_count,
                ])->values())),
            'excerpt' => Str::limit($this->description, 240),
            'description' => $this->when($detail, $this->description),
            'language' => $this->language,
            'level' => $this->level,
            'price' => $this->price,
            'currency' => $this->currency,
            'is_free' => $this->price === '0.00',
            'intro_youtube_id' => $this->when($detail, $this->intro_youtube_id),
            'published_at' => $this->published_at?->toISOString(),
            'category' => $this->whenLoaded('category', fn () => [
                'id' => $this->category->id,
                'name' => $this->category->name,
                'slug' => $this->category->slug,
            ]),
            'instructor' => $this->whenLoaded('instructor', fn () => [
                'id' => $this->instructor->id,
                'name' => $this->instructor->name,
                'has_public_profile' => $this->instructor->role === 'instructor'
                    && $this->instructor->status === 'active' && $this->instructor->has_approved_profile,
            ]),
        ];
    }
}
