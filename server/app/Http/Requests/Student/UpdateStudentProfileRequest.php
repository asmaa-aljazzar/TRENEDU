<?php

namespace App\Http\Requests\Student;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateStudentProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->role === 'student';
    }

    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'locale' => ['sometimes', 'required', Rule::in(['en', 'ar'])],
            'id' => ['missing'],
            'user_id' => ['missing'],
            'student_id' => ['missing'],
            'email' => ['missing'],
            'role' => ['missing'],
            'status' => ['missing'],
            'password' => ['missing'],
            'email_verified_at' => ['missing'],
        ];
    }
}
