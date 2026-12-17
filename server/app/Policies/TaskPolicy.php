<?php

namespace App\Policies;

use App\Models\Lesson;
use App\Models\Task;
use App\Models\User;

class TaskPolicy
{
    public function viewAny(User $user, Lesson $lesson): bool
    {
        return ! $lesson->trashed() && $user->can('view', $lesson);
    }

    public function view(User $user, Task $task): bool
    {
        return $this->viewAny($user, $task->lesson);
    }

    public function create(User $user, Lesson $lesson): bool
    {
        return ! $lesson->trashed() && $user->can('update', $lesson);
    }

    public function update(User $user, Task $task): bool
    {
        return $this->create($user, $task->lesson);
    }

    public function delete(User $user, Task $task): bool
    {
        return $this->update($user, $task);
    }
}
