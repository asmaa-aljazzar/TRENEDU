<?php

namespace App\Http\Requests\Lesson;

use App\Models\Lesson;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreLessonRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('create', [Lesson::class, $this->route('course')]);
    }

    public function rules(): array
    {
        return $this->lessonRules(['required'], ['sometimes', 'required']);
    }

    protected function lessonRules(array $presence, ?array $positionPresence = null): array
    {
        return [
            'title' => [...$presence, 'string', 'max:255'],
            'position' => [...($positionPresence ?? $presence), 'integer', 'min:1', 'max:4294967295',
                Rule::unique('lessons', 'position')->where('course_id', $this->route('course')->id)
                    ->ignore($this->route('lesson'))],
            'youtube_id' => ['sometimes', 'nullable', 'string', 'regex:/^[A-Za-z0-9_-]{11}$/'],
            'content' => ['sometimes', 'nullable', 'string', 'max:100000'],
            'estimated_minutes' => ['sometimes', 'nullable', 'integer', 'between:1,1440'],
            'course_id' => ['prohibited'],
            'deleted_at' => ['prohibited'],
            'created_at' => ['prohibited'],
            'updated_at' => ['prohibited'],
        ];
    }
}
