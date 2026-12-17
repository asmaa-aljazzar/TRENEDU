<?php

namespace App\Policies;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\User;

class LessonProgressPolicy
{
    public function learn(User $user, Course $course): bool
    {
        return $user->status === 'active' && in_array($user->role, ['student', 'instructor'], true)
            && ! $course->trashed() && $course->status === 'published' && $course->instructor_id !== $user->id
            && $course->enrollments()->where('student_id', $user->id)
                ->whereIn('status', ['active', 'completed'])->whereNull('revoked_at')->exists();
    }

    public function review(User $user, Enrollment $enrollment): bool
    {
        return ! $enrollment->course->trashed() && $user->can('view', $enrollment->course);
    }
}
