<?php

namespace App\Policies;

use App\Models\Submission;
use App\Models\Task;
use App\Models\User;

class SubmissionPolicy
{
    public function participate(User $user, Task $task): bool
    {
        $lesson = $task->lesson;
        $course = $lesson->course;

        return $user->status === 'active'
            && in_array($user->role, ['student', 'instructor'], true)
            && ! $task->trashed() && ! $lesson->trashed() && ! $course->trashed()
            && $course->status === 'published'
            && $course->instructor_id !== $user->id
            && $course->enrollments()->where('student_id', $user->id)
                ->whereIn('status', ['active', 'completed'])->whereNull('revoked_at')->exists();
    }

    public function review(User $user, Task $task): bool
    {
        return ! $task->trashed() && $user->can('view', $task);
    }

    public function view(User $user, Submission $submission): bool
    {
        return $this->review($user, $submission->task)
            || ($submission->student_id === $user->id && $this->participate($user, $submission->task));
    }

    public function update(User $user, Submission $submission): bool
    {
        return $this->review($user, $submission->task);
    }
}
