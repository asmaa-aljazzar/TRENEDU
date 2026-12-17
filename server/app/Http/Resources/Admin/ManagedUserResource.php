<?php

namespace App\Http\Resources\Admin;

use App\Http\Resources\Auth\UserResource;
use Illuminate\Http\Request;

class ManagedUserResource extends UserResource
{
    public function toArray(Request $request): array
    {
        return [
            ...parent::toArray($request),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
            'instructor_profile' => $this->whenLoaded('instructorProfile', fn () => [
                'id' => $this->instructorProfile->id,
                'headline' => $this->instructorProfile->headline,
                'approval_status' => $this->instructorProfile->approval_status,
            ]),
        ];
    }
}
