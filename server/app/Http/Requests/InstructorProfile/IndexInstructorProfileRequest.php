<?php

namespace App\Http\Requests\InstructorProfile;

use App\Models\InstructorProfile;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IndexInstructorProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('review', InstructorProfile::class);
    }

    public function rules(): array
    {
        return [
            'approval_status' => ['sometimes', 'required', Rule::in(['pending', 'approved', 'rejected'])],
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
        ];
    }
}
