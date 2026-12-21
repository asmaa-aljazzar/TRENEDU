<?php

namespace App\Policies;

use App\Models\Course;
use App\Models\Review;
use App\Models\User;

class ReviewPolicy
{
    public function viewAny(User $user, Course $course): bool
    {
        return $user->status === 'active'
            && in_array($user->role, ['student', 'instructor'], true)
            && ! $course->trashed()
            && $course->status === 'published';
    }

    public function create(User $user, Course $course): bool
    {
        if (! $this->viewAny($user, $course) || $course->instructor_id === $user->id) {
            return false;
        }
        $enrollment = $course->enrollments()->where('student_id', $user->id)->allowsContent()
            ->withLessonProgressCounts()->first();

        return $enrollment?->total_lessons > 0 && $enrollment->completed_lessons == $enrollment->total_lessons;
    }

    public function view(User $user, Review $review, Course $course): bool
    {
        return $this->viewAny($user, $course)
            && (! $review->is_hidden || $review->student_id === $user->id);
    }

    public function update(User $user, Review $review, Course $course): bool
    {
        return $review->student_id === $user->id && $this->create($user, $course);
    }

    public function delete(User $user, Review $review, Course $course): bool
    {
        return $review->student_id === $user->id
            && $this->viewAny($user, $course)
            && $course->instructor_id !== $user->id
            && $course->enrollments()->where('student_id', $user->id)->allowsContent()->exists();
    }

    public function inspect(User $user, Course $course): bool
    {
        return ! $course->trashed() && $user->can('view', $course);
    }

    public function moderate(User $user, Course $course): bool
    {
        return $user->status === 'active' && $user->role === 'admin' && ! $course->trashed();
    }
}
