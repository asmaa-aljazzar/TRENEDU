<?php

namespace Database\Factories;

use App\Models\Subscription;
use Illuminate\Support\Str;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Subscription>
 */
class SubscriptionFactory extends Factory
{
    public function definition(): array
    {
        return [
            'instructor_id' => UserFactory::new()->approvedInstructor(),
            'plan' => 'premium_monthly',
            'status' => 'pending',
            'cancel_at_period_end' => false,
        ];
    }

    public function premiumActive(): static
    {
        $ends = now()->addWeeks(3);

        return $this->state([
            'status' => 'active',
            'starts_at' => now()->subWeek(),
            'current_period_ends_at' => $ends,
            'paid_through_at' => $ends,
            'paid_invoice_id' => 'demo_invoice_'.Str::uuid(),
        ]);
    }
}
