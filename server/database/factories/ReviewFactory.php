<?php

namespace Database\Factories;

use App\Models\Review;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Review>
 */
class ReviewFactory extends Factory
{
    public function definition(): array
    {
        return [
            'student_id' => UserFactory::new(),
            'course_id' => CourseFactory::new()->published(),
            'rating' => fake()->numberBetween(3, 5),
            'comment' => 'The exercises helped me apply the material.',
            'is_hidden' => false,
        ];
    }

    public function configure(): static
    {
        return $this->afterCreating(function (Review $review): void {
            $course = $review->course;
            if ($course->status === 'published' && $course->price === '0.00') {
                $course->enrollments()->firstOrCreate(['student_id' => $review->student_id]);
            }
        });
    }

    public function hidden(): static
    {
        return $this->state(['is_hidden' => true]);
    }
}
