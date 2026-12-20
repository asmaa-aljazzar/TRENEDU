<?php

namespace App\Http\Resources\Catalog;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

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
        ];
    }
}
