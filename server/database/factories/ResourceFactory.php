<?php

namespace Database\Factories;

use App\Models\Resource;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Resource>
 */
class ResourceFactory extends Factory
{
    public function definition(): array
    {
        return [
            'lesson_id' => LessonFactory::new(),
            'title' => ucfirst(fake()->words(3, true)),
            'file_url' => 'https://example.com/resources/worksheet.pdf',
        ];
    }
}
