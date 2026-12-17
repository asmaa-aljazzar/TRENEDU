<?php

namespace App\Http\Resources\Dashboard;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StudentDashboardResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'enrolled_courses' => DashboardCourseResource::collection($this->resource['courses']),
            'upcoming_tasks' => DashboardTaskResource::collection($this->resource['tasks']),
        ];
    }
}
