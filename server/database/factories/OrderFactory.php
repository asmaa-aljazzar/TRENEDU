<?php

namespace Database\Factories;

use App\Models\Order;
use App\Models\Course;
use Brick\Math\BigDecimal;
use Brick\Math\RoundingMode;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Order>
 */
class OrderFactory extends Factory
{
    public function definition(): array
    {
        return [
            'student_id' => UserFactory::new(),
            'course_id' => CourseFactory::new()->published()->paid(),
            'amount' => fn (array $attributes) => Course::withTrashed()->findOrFail($attributes['course_id'])->price,
            'currency' => fn (array $attributes) => Course::withTrashed()->findOrFail($attributes['course_id'])->currency,
            'commission_rate' => '20.00',
            'platform_fee' => fn (array $attributes) => (string) BigDecimal::of($attributes['amount'])
                ->multipliedBy($attributes['commission_rate'])->dividedBy(100, 2, RoundingMode::HalfUp),
            'instructor_earning' => fn (array $attributes) => (string) BigDecimal::of($attributes['amount'])
                ->minus($attributes['platform_fee'])->toScale(2),
            'status' => 'pending',
        ];
    }

    public function completed(): static
    {
        return $this->state(['status' => 'completed', 'completed_at' => now(), 'refunded_at' => null]);
    }

    public function refunded(): static
    {
        return $this->state([
            'status' => 'refunded',
            'completed_at' => now()->subDay(),
            'refunded_at' => now(),
        ]);
    }
}
