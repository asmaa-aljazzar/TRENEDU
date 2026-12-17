<?php

namespace App\Http\Requests\Enrollment;

use Illuminate\Foundation\Http\FormRequest;

class UpdateEnrollmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('enrollment'));
    }

    public function rules(): array
    {
        return [
            'status' => ['required', 'in:active,completed,revoked'],
            'student_id' => ['prohibited'],
            'course_id' => ['prohibited'],
            'order_id' => ['prohibited'],
            'completed_at' => ['prohibited'],
            'revoked_at' => ['prohibited'],
            'enrolled_at' => ['prohibited'],
        ];
    }
}
