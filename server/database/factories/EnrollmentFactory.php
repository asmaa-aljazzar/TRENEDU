<?php

namespace Database\Factories;

use App\Models\Enrollment;
use App\Models\Order;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Enrollment>
 */
class EnrollmentFactory extends Factory
{
    public function definition(): array
    {
        return [
            'student_id' => UserFactory::new(),
            'course_id' => CourseFactory::new()->published(),
            'status' => 'active',
            'enrolled_at' => now()->subDays(7),
        ];
    }

    public function completed(): static
    {
        return $this->state(['status' => 'completed', 'completed_at' => now(), 'revoked_at' => null]);
    }

    public function revoked(string $reason = 'admin'): static
    {
        return $this->state(['status' => 'revoked', 'revoked_at' => now(), 'revocation_reason' => $reason]);
    }

    public function forOrder(Order $order): static
    {
        return $this->state([
            'order_id' => $order->id,
            'student_id' => $order->student_id,
            'course_id' => $order->course_id,
            'enrolled_at' => $order->completed_at ?? now(),
        ]);
    }
}
