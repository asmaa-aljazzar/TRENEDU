<?php

namespace App\Http\Resources\Settlement;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class InstructorSettlementResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'order_id' => $this->order_id,
            'instructor_id' => $this->instructor_id,
            'status' => $this->status,
            'reason' => $this->reason,
            'currency' => $this->order->currency,
            'recorded_earning' => $this->order->instructor_earning,
            'transferred_minor' => $this->stripe_transfer_id ? $this->transfer_amount : 0,
            'reversed_minor' => $this->reversed_amount,
            'release_at' => $this->release_at->toISOString(),
            'stripe_transfer_id' => $this->when($request->routeIs('admin.*'), $this->stripe_transfer_id),
        ];
    }
}
