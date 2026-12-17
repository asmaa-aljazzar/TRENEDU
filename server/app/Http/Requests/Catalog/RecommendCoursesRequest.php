<?php

namespace App\Http\Requests\Catalog;

use App\Models\Enrollment;
use Illuminate\Foundation\Http\FormRequest;

class RecommendCoursesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('learn', Enrollment::class);
    }

    public function rules(): array
    {
        return ['limit' => ['sometimes', 'integer', 'between:1,30'], 'student_id' => ['missing']];
    }
}
