<?php

namespace App\Policies;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\User;

class EnrollmentPolicy
{
    public function learn(User $user): bool
    {
        return $user->status === 'active' && in_array($user->role, ['student', 'instructor'], true);
    }

    public function create(User $user, Course $course): bool
    {
        return $this->learn($user) && ! $course->trashed()
            && $course->status === 'published' && $course->instructor_id !== $user->id;
    }

    public function review(User $user, Course $course): bool
    {
        return ! $course->trashed() && $user->can('view', $course);
    }

    public function accessContent(User $user, Course $course): bool
    {
        return $this->create($user, $course)
            && $course->enrollments()->where('student_id', $user->id)
                ->whereIn('status', ['active', 'completed'])->whereNull('revoked_at')->exists();
    }

    public function view(User $user, Enrollment $enrollment): bool
    {
        return ($this->learn($user) && $enrollment->student_id === $user->id)
            || $this->review($user, $enrollment->course);
    }

    public function update(User $user, Enrollment $enrollment): bool
    {
        return $user->status === 'active' && $user->role === 'admin' && ! $enrollment->course->trashed();
    }
}
