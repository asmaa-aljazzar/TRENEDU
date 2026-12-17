<?php

namespace App\Http\Requests\Progress;

use App\Models\LessonProgress;
use Illuminate\Foundation\Http\FormRequest;

class UpdateProgressRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('learn', [LessonProgress::class, $this->route('course')]);
    }

    public function rules(): array
    {
        return [
            'is_completed' => ['required', 'boolean'],
            'enrollment_id' => ['prohibited'],
            'student_id' => ['prohibited'],
            'course_id' => ['prohibited'],
            'lesson_id' => ['prohibited'],
            'completed_at' => ['prohibited'],
        ];
    }
}
