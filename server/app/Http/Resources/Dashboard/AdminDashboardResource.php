<?php

namespace App\Http\Resources\Dashboard;

use App\Http\Resources\Admin\ManagedUserResource;
use App\Http\Resources\Enrollment\EnrollmentResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminDashboardResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'totals' => $this->resource['totals'],
            'analytics' => $this->resource['analytics'],
            'recent_users' => ManagedUserResource::collection($this->resource['users']),
            'recent_courses' => DashboardCourseSummaryResource::collection($this->resource['courses']),
            'recent_enrollments' => EnrollmentResource::collection($this->resource['enrollments']),
            'recent_orders' => AdminDashboardOrderResource::collection($this->resource['orders']),
            'platform_revenue' => DashboardEarningsResource::collection($this->resource['revenue']),
        ];
    }
}
