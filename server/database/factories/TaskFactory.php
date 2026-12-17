<?php

namespace Database\Factories;

use App\Models\Task;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Task>
 */
class TaskFactory extends Factory
{
    public function definition(): array
    {
        return [
            'lesson_id' => LessonFactory::new()->for(CourseFactory::new()->published()),
            'title' => 'Apply the lesson concepts',
            'type' => 'assignment',
            'instructions' => 'Share a short explanation and a working example.',
            'questions' => null,
            'is_ai_generated' => false,
            'due_at' => now()->addWeek(),
            'pass_score' => 60,
        ];
    }

    public function quiz(bool $withWrittenQuestion = false): static
    {
        $questions = [[
            'id' => 'q1',
            'type' => 'multiple_choice',
            'prompt' => 'Which HTTP status indicates that a resource was created?',
            'points' => 2,
            'options' => [['id' => 'a', 'text' => '200'], ['id' => 'b', 'text' => '201']],
            'correct_option_id' => 'b',
        ]];

        if ($withWrittenQuestion) {
            $questions[] = [
                'id' => 'q2',
                'type' => 'written',
                'prompt' => 'Explain how you would verify the result in an API test.',
                'points' => 3,
            ];
        }

        return $this->state([
            'title' => 'Check your understanding',
            'type' => 'quiz',
            'instructions' => 'Answer each question before submitting.',
            'questions' => $questions,
        ]);
    }
}
