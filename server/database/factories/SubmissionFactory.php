<?php

namespace Database\Factories;

use App\Models\Submission;
use App\Models\Task;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Submission>
 */
class SubmissionFactory extends Factory
{
    public function definition(): array
    {
        return [
            'task_id' => TaskFactory::new(),
            'student_id' => UserFactory::new(),
            'attempt_number' => 1,
            'answers' => function (array $attributes): array {
                $task = Task::withTrashed()->findOrFail($attributes['task_id']);
                if ($task->type === 'assignment') {
                    return ['text' => 'I implemented the example and checked the expected response.'];
                }

                return collect($task->questions)->mapWithKeys(fn (array $question) => [
                    $question['id'] => $question['type'] === 'multiple_choice'
                        ? $question['correct_option_id']
                        : 'I would verify the behavior with an integration test.',
                ])->all();
            },
            'status' => 'submitted',
            'submitted_at' => now(),
        ];
    }

    public function configure(): static
    {
        return $this->afterCreating(function (Submission $submission): void {
            $course = $submission->task->lesson->course;
            if ($course->status === 'published' && $course->price === '0.00') {
                $course->enrollments()->firstOrCreate(['student_id' => $submission->student_id]);
            }
        });
    }

    public function graded(int $grade = 85): static
    {
        return $this->state(['status' => 'graded', 'grade' => $grade, 'graded_at' => now()]);
    }
}
