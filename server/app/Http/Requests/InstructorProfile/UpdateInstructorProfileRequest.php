<?php

namespace App\Http\Requests\InstructorProfile;

use App\Models\InstructorProfile;
use Illuminate\Foundation\Http\FormRequest;

class UpdateInstructorProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('manageOwn', InstructorProfile::class);
    }

    public function rules(): array
    {
        return [
            'headline' => ['sometimes', 'nullable', 'string', 'max:255'],
            'bio' => ['sometimes', 'nullable', 'string', 'max:10000'],
            'portfolio_url' => ['sometimes', 'nullable', 'url:http,https', 'max:2048'],
            'id' => ['missing'],
            'user_id' => ['missing'],
            'name' => ['missing'],
            'email' => ['missing'],
            'password' => ['missing'],
            'role' => ['missing'],
            'status' => ['missing'],
            'approval_status' => ['missing'],
            'approved_by' => ['missing'],
            'approved_at' => ['missing'],
            'rejection_reason' => ['missing'],
        ];
    }
}
