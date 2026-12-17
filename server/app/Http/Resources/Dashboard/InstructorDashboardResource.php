<?php

namespace App\Http\Resources\Dashboard;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class InstructorDashboardResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'totals' => $this->resource['totals'],
            'courses' => InstructorDashboardCourseResource::collection($this->resource['courses']),
            'recent_enrollments' => InstructorDashboardEnrollmentResource::collection($this->resource['enrollments']),
            'pending_submissions' => PendingDashboardSubmissionResource::collection($this->resource['submissions']),
            'earnings' => DashboardEarningsResource::collection($this->resource['earnings']),
        ];
    }
}
