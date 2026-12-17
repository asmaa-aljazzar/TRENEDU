<?php

namespace App\Policies;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\User;

class LessonProgressPolicy
{
    public function learn(User $user, Course $course): bool
    {
        return $user->can('accessContent', [Enrollment::class, $course]);
    }

    public function review(User $user, Enrollment $enrollment): bool
    {
        return ! $enrollment->course->trashed() && $user->can('view', $enrollment->course);
    }
}
