<?php

namespace App\Http\Requests\Enrollment;

use App\Models\Enrollment;
use Illuminate\Foundation\Http\FormRequest;

class StoreEnrollmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('create', [Enrollment::class, $this->route('course')]);
    }

    public function rules(): array
    {
        return array_fill_keys(['student_id', 'course_id', 'order_id', 'status', 'enrolled_at', 'completed_at', 'revoked_at'], ['prohibited']);
    }
}
