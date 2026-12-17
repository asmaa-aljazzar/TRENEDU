<?php

namespace App\Policies;

use App\Models\User;

class InstructorProfilePolicy
{
    public function manageOwn(User $user): bool
    {
        return $user->role === 'instructor' && $user->status === 'active';
    }

    public function review(User $user): bool
    {
        return $user->role === 'admin' && $user->status === 'active';
    }
}
