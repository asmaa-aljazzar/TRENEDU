<?php

namespace App\Http\Requests\Lesson;

class UpdateLessonRequest extends StoreLessonRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('lesson'));
    }

    public function rules(): array
    {
        return $this->lessonRules($this->isMethod('PATCH') ? ['sometimes', 'required'] : ['required']);
    }
}
