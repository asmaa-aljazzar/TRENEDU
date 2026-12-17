<?php

namespace Database\Factories;

use App\Models\Lesson;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Lesson>
 */
class LessonFactory extends Factory
{
    public function definition(): array
    {
        return [
            'course_id' => CourseFactory::new(),
            'title' => ucfirst(fake()->words(3, true)),
            'content' => fake()->paragraph(3),
            'position' => 1,
        ];
    }
}
