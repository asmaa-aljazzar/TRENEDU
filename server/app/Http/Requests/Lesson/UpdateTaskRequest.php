<?php

namespace App\Http\Requests\Lesson;

class UpdateTaskRequest extends StoreTaskRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('task'));
    }

    public function rules(): array
    {
        return $this->taskRules($this->isMethod('PATCH') ? ['sometimes', 'required'] : ['required']);
    }
}
