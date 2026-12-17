<?php

namespace App\Http\Requests\Submission;

use App\Models\Submission;
use App\Models\Task;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\ValidationException;

class StoreSubmissionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('participate', [Submission::class, $this->route('task')]);
    }

    public function rules(): array
    {
        return [
            'answers' => ['sometimes', 'nullable', 'array', 'max:100'],
            'answers.*' => ['required', 'string', 'max:20000'],
            'file_url' => ['sometimes', 'nullable', 'string', 'url:http,https', 'max:2048'],
            'student_id' => ['prohibited'],
            'task_id' => ['prohibited'],
            'attempt_number' => ['prohibited'],
            'grade' => ['prohibited'],
            'status' => ['prohibited'],
            'ai_feedback' => ['prohibited'],
            'ai_suggested_grade' => ['prohibited'],
            'submitted_at' => ['prohibited'],
            'graded_at' => ['prohibited'],
        ];
    }

    public function dataFor(Task $task): array
    {
        $data = $this->safe()->only(['answers', 'file_url']);
        $answers = $data['answers'] ?? [];
        $errors = [];

        if ($task->type === 'assignment') {
            if (array_diff(array_keys($answers), ['text']) !== []) {
                $errors['answers'] = 'Assignment answers support only the text field.';
            }
            if ((! isset($answers['text']) || trim($answers['text']) === '') && empty($data['file_url'])) {
                $errors['answers'] = 'Provide assignment text or a file URL.';
            }
        } else {
            $questions = $task->questions ?? [];
            if ($questions === []) {
                $errors['answers'] = 'This quiz has no questions.';
            }
            if (! empty($data['file_url'])) {
                $errors['file_url'] = 'Quiz submissions cannot include a file URL.';
            }
            $ids = array_column($questions, 'id');
            if (array_diff(array_keys($answers), $ids) !== [] || count($answers) !== count($questions)) {
                $errors['answers'] = 'Answer every question using its question ID, without extra IDs.';
            }
            foreach ($questions as $question) {
                $answer = $answers[$question['id']] ?? null;
                if (! is_string($answer) || trim($answer) === '') {
                    $errors['answers.'.$question['id']] = 'An answer is required.';
                } elseif ($question['type'] === 'multiple_choice'
                    && ! in_array($answer, array_column($question['options'], 'id'), true)) {
                    $errors['answers.'.$question['id']] = 'Choose an option belonging to this question.';
                }
            }
        }

        if ($errors !== []) {
            throw ValidationException::withMessages($errors);
        }

        return $data;
    }
}
