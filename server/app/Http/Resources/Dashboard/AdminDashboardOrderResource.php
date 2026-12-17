<?php

namespace App\Http\Resources\Dashboard;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminDashboardOrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'student_id' => $this->student_id,
            'course_id' => $this->course_id,
            'course_title' => $this->course->title,
            'course_deleted' => $this->course->trashed(),
            'status' => $this->status,
            'amount' => $this->amount,
            'currency' => $this->currency,
            'platform_fee' => $this->platform_fee,
            'instructor_earning' => $this->instructor_earning,
            'created_at' => $this->created_at?->toISOString(),
            'completed_at' => $this->completed_at?->toISOString(),
            'refunded_at' => $this->refunded_at?->toISOString(),
        ];
    }
}
