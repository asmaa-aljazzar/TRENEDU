<?php

namespace App\Policies;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Review;
use App\Models\User;

class ReviewReportPolicy
{
    public function create(User $user, Course $course, Review $review, bool $asInstructor): bool
    {
        if ($review->is_hidden || $review->student_id === $user->id) {
            return false;
        }

        if ($asInstructor) {
            return $user->role === 'instructor' && $user->can('inspect', [Review::class, $course]);
        }

        return $user->can('accessContent', [Enrollment::class, $course]);
    }

    public function moderate(User $user): bool
    {
        return $user->role === 'admin' && $user->status === 'active';
    }
}
