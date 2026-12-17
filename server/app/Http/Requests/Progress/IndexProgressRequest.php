<?php

namespace App\Http\Requests\Progress;

use App\Models\LessonProgress;
use Illuminate\Foundation\Http\FormRequest;

class IndexProgressRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->routeIs('student.*')
            ? $this->user()->can('learn', [LessonProgress::class, $this->route('course')])
            : $this->user()->can('review', [LessonProgress::class, $this->route('enrollment')]);
    }

    public function rules(): array
    {
        return [
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ];
    }
}
