<?php

namespace App\Policies;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Order;
use App\Models\User;

class OrderPolicy
{
    public function checkout(User $user, Course $course): bool
    {
        return $user->can('create', [Enrollment::class, $course]);
    }

    public function learnerHistory(User $user): bool
    {
        return $user->can('learn', Enrollment::class);
    }

    public function view(User $user, Order $order): bool
    {
        return $this->learnerHistory($user) && $order->student_id === $user->id;
    }

    public function instructorHistory(User $user, Course $course): bool
    {
        return $user->role === 'instructor' && $user->can('view', $course);
    }

    public function adminHistory(User $user): bool
    {
        return $user->role === 'admin' && $user->status === 'active';
    }
}
