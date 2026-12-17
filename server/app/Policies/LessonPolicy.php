<?php

namespace App\Policies;

use App\Models\Course;
use App\Models\Lesson;
use App\Models\User;

class LessonPolicy
{
    public function viewAny(User $user, Course $course): bool
    {
        return ! $course->trashed() && $user->can('view', $course);
    }

    public function view(User $user, Lesson $lesson): bool
    {
        return $this->viewAny($user, $lesson->course);
    }

    public function create(User $user, Course $course): bool
    {
        return ! $course->trashed() && $user->can('update', $course);
    }

    public function update(User $user, Lesson $lesson): bool
    {
        return $this->create($user, $lesson->course);
    }

    public function delete(User $user, Lesson $lesson): bool
    {
        return $this->update($user, $lesson);
    }
}
