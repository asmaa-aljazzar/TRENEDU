<?php

namespace App\Http\Resources\Dashboard;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DashboardCourseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $total = (int) $this->total_lessons;
        $completed = (int) $this->completed_lessons;

        return [
            'enrollment_id' => $this->id,
            'status' => $this->status,
            'enrolled_at' => $this->enrolled_at?->toISOString(),
            'completed_at' => $this->completed_at?->toISOString(),
            'course' => [
                'id' => $this->course->id,
                'title' => $this->course->title,
                'slug' => $this->course->slug,
            ],
            'progress' => [
                'total_lessons' => $total,
                'completed_lessons' => $completed,
                'completion_percentage' => $total === 0 ? 0 : (int) round(100 * $completed / $total),
            ],
        ];
    }
}
