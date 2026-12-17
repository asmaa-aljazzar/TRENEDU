<?php

namespace Database\Factories;

use App\Models\Enrollment;
use App\Models\LessonProgress;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<LessonProgress>
 */
class LessonProgressFactory extends Factory
{
    public function definition(): array
    {
        return [
            'enrollment_id' => EnrollmentFactory::new(),
            'lesson_id' => function (array $attributes): int {
                $course = Enrollment::query()->findOrFail($attributes['enrollment_id'])->course;
                $lesson = $course->lessons()->orderBy('position')->first();
                if ($lesson === null) {
                    $position = (int) $course->lessons()->withTrashed()->max('position') + 1;
                    $lesson = LessonFactory::new()->for($course)->create(['position' => $position]);
                }

                return $lesson->id;
            },
            'completed_at' => now(),
        ];
    }

    public function incomplete(): static
    {
        return $this->state(['completed_at' => null]);
    }
}
