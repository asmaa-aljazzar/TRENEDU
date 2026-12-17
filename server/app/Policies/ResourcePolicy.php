<?php

namespace App\Policies;

use App\Models\Lesson;
use App\Models\Resource;
use App\Models\User;

class ResourcePolicy
{
    public function viewAny(User $user, Lesson $lesson): bool
    {
        return ! $lesson->trashed() && $user->can('view', $lesson);
    }

    public function view(User $user, Resource $resource): bool
    {
        return $this->viewAny($user, $resource->lesson);
    }

    public function create(User $user, Lesson $lesson): bool
    {
        return ! $lesson->trashed() && $user->can('update', $lesson);
    }

    public function update(User $user, Resource $resource): bool
    {
        return $this->create($user, $resource->lesson);
    }

    public function delete(User $user, Resource $resource): bool
    {
        return $this->update($user, $resource);
    }
}
