<?php

namespace App\Http\Resources\InstructorProfile;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class InstructorProfileResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'headline' => $this->headline,
            'bio' => $this->bio,
            'portfolio_url' => $this->portfolio_url,
            'approval_status' => $this->approval_status,
            'approved_at' => $this->approved_at?->toISOString(),
            'rejection_reason' => $this->rejection_reason,
            $this->mergeWhen($request->routeIs('admin.*'), fn () => [
                'approved_by' => $this->approved_by,
                'instructor' => $this->whenLoaded('user', fn () => [
                    'name' => $this->user->name,
                    'email' => $this->user->email,
                    'status' => $this->user->status,
                ]),
            ]),
        ];
    }
}
