<?php

namespace App\Http\Resources\Enrollment;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EnrollmentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'student_id' => $this->student_id,
            'course_id' => $this->course_id,
            'status' => $this->status,
            'order_id' => $this->when($request->user()->id === $this->student_id || $request->user()->role === 'admin', $this->order_id),
            'enrolled_at' => $this->enrolled_at?->toISOString(),
            'completed_at' => $this->completed_at?->toISOString(),
            'revoked_at' => $this->revoked_at?->toISOString(),
            'progress' => $this->whenHas('total_lessons', fn () => [
                'total_lessons' => (int) $this->total_lessons,
                'completed_lessons' => (int) $this->completed_lessons,
            ]),
            'course' => $this->whenLoaded('course', fn () => [
                'id' => $this->course->id,
                'title' => $this->course->title,
                'slug' => $this->course->slug,
                'status' => $this->course->status,
                'deleted' => $this->course->trashed(),
                'cover_url' => $this->course->cover_image ? asset($this->course->cover_image) : null,
                'category_name' => $this->when($this->course->relationLoaded('category'),
                    fn () => $this->course->category?->name),
            ]),
        ];
    }
}
