<?php

namespace App\Http\Resources\Admin;

use App\Http\Resources\Auth\UserResource;
use Illuminate\Http\Request;

class InstructorResource extends UserResource
{
    public function toArray(Request $request): array
    {
        return [
            ...parent::toArray($request),
            'profile' => $this->whenLoaded('instructorProfile', fn () => [
                'id' => $this->instructorProfile->id,
                'headline' => $this->instructorProfile->headline,
                'bio' => $this->instructorProfile->bio,
                'portfolio_url' => $this->instructorProfile->portfolio_url,
                'approval_status' => $this->instructorProfile->approval_status,
                'approved_by' => $this->instructorProfile->approved_by,
                'approved_at' => $this->instructorProfile->approved_at?->toISOString(),
            ]),
        ];
    }
}
