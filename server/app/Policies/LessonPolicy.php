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
        return ! $course->trashed() && ($user->can('update', $course)
            || ($course->status === 'published' && $user->can('view', $course)));
    }

    public function update(User $user, Lesson $lesson): bool
    {
        return ! $lesson->course->trashed() && $user->can('update', $lesson->course);
    }

    public function delete(User $user, Lesson $lesson): bool
    {
        return $this->update($user, $lesson);
    }

    public function editDetails(User $user, Lesson $lesson): bool
    {
        return ! $lesson->course->trashed() && $user->can('editDetails', $lesson->course);
    }
}
