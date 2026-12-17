<?php

namespace App\Http\Requests\InstructorProfile;

use App\Models\InstructorProfile;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DecideInstructorProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('review', InstructorProfile::class);
    }

    public function rules(): array
    {
        return [
            'approval_status' => ['required', Rule::in(['pending', 'approved', 'rejected'])],
            'rejection_reason' => ['required_if:approval_status,rejected', 'prohibited_unless:approval_status,rejected', 'nullable', 'string', 'max:2000'],
            'approved_by' => ['missing'],
            'approved_at' => ['missing'],
            'user_id' => ['missing'],
            'headline' => ['missing'],
            'bio' => ['missing'],
            'portfolio_url' => ['missing'],
        ];
    }
}
