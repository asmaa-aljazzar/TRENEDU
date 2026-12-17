<?php

namespace App\Policies;

use App\Models\Course;
use App\Models\Subscription;
use App\Models\User;

class SubscriptionPolicy
{
    public function bill(User $user): bool
    {
        return $user->can('teach', Course::class);
    }

    public function audit(User $user): bool
    {
        return $user->role === 'admin' && $user->status === 'active';
    }

    public function manage(User $user): bool
    {
        return $user->role === 'instructor' && $user->status === 'active';
    }

    public function view(User $user, Subscription $subscription): bool
    {
        return $this->manage($user) && $subscription->instructor_id === $user->id;
    }
}
