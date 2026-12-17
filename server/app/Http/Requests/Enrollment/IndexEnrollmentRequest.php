<?php

namespace App\Http\Requests\Enrollment;

use App\Models\Enrollment;
use Illuminate\Foundation\Http\FormRequest;

class IndexEnrollmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->routeIs('student.*')
            ? $this->user()->can('learn', Enrollment::class)
            : $this->user()->can('review', [Enrollment::class, $this->route('course')]);
    }

    public function rules(): array
    {
        return [
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'status' => ['sometimes', 'in:active,completed,revoked'],
        ];
    }
}
