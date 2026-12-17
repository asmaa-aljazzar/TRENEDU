<?php

namespace App\Http\Requests\Lesson;

use App\Models\Task;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class StoreTaskRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('create', [Task::class, $this->route('lesson')]);
    }

    public function rules(): array
    {
        return $this->taskRules(['required']);
    }

    protected function taskRules(array $presence): array
    {
        return [
            'title' => [...$presence, 'string', 'max:255'],
            'type' => [...$presence, 'in:quiz,assignment'],
            'instructions' => ['sometimes', 'nullable', 'string', 'max:10000'],
            'questions' => ['sometimes', 'nullable', 'array', 'list', 'max:100'],
            'questions.*' => ['array:id,type,prompt,points,options,correct_option_id'],
            'questions.*.id' => ['required', 'string', 'max:50', 'distinct:strict'],
            'questions.*.type' => ['required', 'in:multiple_choice,written'],
            'questions.*.prompt' => ['required', 'string', 'max:5000'],
            'questions.*.points' => ['required', 'integer', 'min:1', 'max:100'],
            'questions.*.options' => ['sometimes', 'array', 'list', 'min:2', 'max:10'],
            'questions.*.options.*' => ['array:id,text'],
            'questions.*.options.*.id' => ['required', 'string', 'max:50'],
            'questions.*.options.*.text' => ['required', 'string', 'max:2000'],
            'questions.*.correct_option_id' => ['sometimes', 'string', 'max:50'],
            'due_at' => ['sometimes', 'nullable', 'date'],
            'pass_score' => ['sometimes', 'required', 'integer', 'between:0,100'],
            'lesson_id' => ['prohibited'],
            'course_id' => ['prohibited'],
            'is_ai_generated' => ['prohibited'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }
            $task = $this->route('task');
            $type = $this->input('type', $task?->type);
            $questions = $this->input('questions', $task?->questions);
            if ($type === 'assignment' && ! empty($questions)) {
                $validator->errors()->add('questions', 'Assignments cannot contain quiz questions.');
                return;
            }
            if ($type !== 'quiz') {
                return;
            }
            if (empty($questions)) {
                $validator->errors()->add('questions', 'A quiz needs at least one question.');
                return;
            }
            foreach ($questions as $index => $question) {
                $options = $question['options'] ?? [];
                if ($question['type'] === 'written') {
                    if (isset($question['options']) || isset($question['correct_option_id'])) {
                        $validator->errors()->add("questions.$index", 'Written questions cannot contain options or an answer key.');
                    }
                    continue;
                }
                $ids = array_column($options, 'id');
                if (count($options) < 2 || count($ids) !== count(array_unique($ids))
                    || ! in_array($question['correct_option_id'] ?? null, $ids, true)) {
                    $validator->errors()->add("questions.$index", 'Multiple choice needs unique options and a matching correct option ID.');
                }
            }
        });
    }
}
