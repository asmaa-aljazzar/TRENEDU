<?php

namespace App\Policies;

use App\Models\Course;
use App\Models\User;

class CoursePolicy
{
    public function teach(User $user): bool
    {
        return $user->status === 'active'
            && $user->role === 'instructor'
            && $user->instructorProfile()->where('approval_status', 'approved')->exists();
    }

    public function viewAny(User $user): bool
    {
        return $this->isAdmin($user) || $this->teach($user);
    }

    public function view(User $user, Course $course): bool
    {
        return $this->isAdmin($user) || ($this->teach($user) && $course->instructor_id === $user->id);
    }

    public function create(User $user): bool
    {
        return $this->viewAny($user);
    }

    public function update(User $user, Course $course): bool
    {
        return $this->isAdmin($user) || ($this->teach($user)
            && $course->instructor_id === $user->id
            && in_array($course->status, ['draft', 'rejected'], true));
    }

    public function delete(User $user, Course $course): bool
    {
        return $this->update($user, $course);
    }

    public function editDetails(User $user, Course $course): bool
    {
        return $this->update($user, $course)
            || ($course->status === 'published' && $this->view($user, $course));
    }

    private function isAdmin(User $user): bool
    {
        return $user->status === 'active' && $user->role === 'admin';
    }
}
