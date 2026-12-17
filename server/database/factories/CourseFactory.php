<?php

namespace Database\Factories;

use App\Models\Course;
use Illuminate\Support\Str;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Course>
 */
class CourseFactory extends Factory
{
    public function definition(): array
    {
        $title = fake()->words(4, true);

        return [
            'instructor_id' => UserFactory::new()->approvedInstructor(),
            'category_id' => CategoryFactory::new(),
            'title' => ucfirst($title),
            'slug' => Str::slug($title).'-'.Str::uuid(),
            'description' => fake()->paragraph(3),
            'language' => 'en',
            'level' => 'beginner',
            'price' => '0.00',
            'currency' => 'USD',
            'status' => 'draft',
        ];
    }

    public function published(): static
    {
        return $this->state(['status' => 'published', 'published_at' => now()]);
    }

    public function paid(string $price = '49.00'): static
    {
        return $this->state(['price' => $price]);
    }
}
