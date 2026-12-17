<?php

namespace App\Http\Resources\Order;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $admin = $request->routeIs('admin.*');

        return [
            'id' => $this->id,
            'course_id' => $this->course_id,
            'amount' => $this->amount,
            'currency' => $this->currency,
            'status' => $this->status,
            'enrollment_id' => $this->enrollment?->id,
            'completed_at' => $this->completed_at?->toISOString(),
            'refunded_at' => $this->refunded_at?->toISOString(),
            'created_at' => $this->created_at?->toISOString(),
            $this->mergeWhen($admin || $request->routeIs('instructor.*'), fn () => [
                'commission_rate' => $this->commission_rate,
                'platform_fee' => $this->platform_fee,
                'instructor_earning' => $this->instructor_earning,
            ]),
            $this->mergeWhen($admin, fn () => [
                'student_id' => $this->student_id,
                'stripe_session_id' => $this->stripe_session_id,
                'stripe_payment_intent_id' => $this->stripe_payment_intent_id,
            ]),
        ];
    }
}
