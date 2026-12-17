<?php

namespace App\Http\Resources\CourseContent;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LearnerTaskResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $detail = $request->routeIs('student.courses.lessons.tasks.show');

        return [
            'id' => $this->id,
            'lesson_id' => $this->lesson_id,
            'title' => $this->title,
            'type' => $this->type,
            'due_at' => $this->due_at?->toISOString(),
            'pass_score' => $this->pass_score,
            'instructions' => $this->when($detail, $this->instructions),
            'questions' => $this->when($detail, fn () => $this->visibleQuestions()),
        ];
    }

    private function visibleQuestions(): array
    {
        if ($this->type !== 'quiz') {
            return [];
        }

        return array_map(fn (array $question) => [
            'id' => $question['id'],
            'type' => $question['type'],
            'prompt' => $question['prompt'],
            'points' => $question['points'],
            'options' => array_map(fn (array $option) => [
                'id' => $option['id'],
                'text' => $option['text'],
            ], $question['options'] ?? []),
        ], $this->questions ?? []);
    }
}
