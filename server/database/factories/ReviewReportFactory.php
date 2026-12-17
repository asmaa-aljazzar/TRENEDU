<?php

namespace Database\Factories;

use App\Models\ReviewReport;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ReviewReport>
 */
class ReviewReportFactory extends Factory
{
    public function definition(): array
    {
        return [
            'review_id' => ReviewFactory::new(),
            'reporter_id' => UserFactory::new(),
            'reason' => 'Please check whether this review is relevant to the course.',
            'status' => 'pending',
        ];
    }

    public function configure(): static
    {
        return $this->afterCreating(function (ReviewReport $report): void {
            $course = $report->review->course;
            if ($course->status === 'published' && $course->price === '0.00' && $course->instructor_id !== $report->reporter_id) {
                $course->enrollments()->firstOrCreate(['student_id' => $report->reporter_id]);
            }
        });
    }

    public function resolved(?User $resolver = null): static
    {
        return $this->state([
            'status' => 'resolved',
            'resolved_by' => $resolver?->id ?? UserFactory::new()->admin(),
            'resolved_at' => now(),
        ]);
    }

    public function dismissed(?User $resolver = null): static
    {
        return $this->resolved($resolver)->state(['status' => 'dismissed']);
    }
}
