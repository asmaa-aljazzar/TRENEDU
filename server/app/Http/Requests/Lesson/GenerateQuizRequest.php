<?php

namespace App\Http\Requests\Lesson;

use App\Models\Task;
use Illuminate\Foundation\Http\FormRequest;

class GenerateQuizRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('create', [Task::class, $this->route('lesson')]);
    }

    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'question_count' => [
                ...($this->boolean('preview') ? ['sometimes'] : []),
                'required', 'integer', 'between:1,10',
            ],
            'source_text' => ['sometimes', 'required', 'string', 'max:12000'],
            'slides' => ['sometimes', 'required', 'file', 'extensions:pdf,pptx,docx,png,jpg,jpeg,webp,txt,md,csv', 'max:5120'],
            'preview' => ['sometimes', 'boolean'],
            'due_at' => ['sometimes', 'nullable', 'date'],
            'pass_score' => ['sometimes', 'required', 'integer', 'between:0,100'],
        ];
    }
}
