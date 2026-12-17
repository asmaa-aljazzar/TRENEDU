<?php

namespace Database\Factories;

use App\Models\InstructorProfile;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<InstructorProfile>
 */
class InstructorProfileFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => UserFactory::new()->instructor(),
            'headline' => fake()->jobTitle(),
            'bio' => fake()->paragraph(),
            'portfolio_url' => 'https://example.com/portfolio',
            'approval_status' => 'pending',
        ];
    }

    public function approved(?User $approver = null): static
    {
        return $this->state([
            'approval_status' => 'approved',
            'approved_by' => $approver?->id ?? UserFactory::new()->admin(),
            'approved_at' => now(),
            'rejection_reason' => null,
        ]);
    }

    public function rejected(): static
    {
        return $this->state([
            'approval_status' => 'rejected',
            'approved_by' => null,
            'approved_at' => null,
            'rejection_reason' => 'Please include a portfolio example that demonstrates your teaching experience.',
        ]);
    }
}
