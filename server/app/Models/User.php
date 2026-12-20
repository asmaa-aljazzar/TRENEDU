<?php

namespace App\Models;

use App\Notifications\Auth\InstructorPasswordSetup;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable implements MustVerifyEmail
{
    use HasApiTokens;
    use HasFactory;
    use Notifiable;
    use SoftDeletes;

    protected $fillable = [
        'name',
        'email',
        'password',
        'avatar',
        'locale',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function requiresEmailVerification(): bool
    {
        return $this->role === 'student';
    }

    public function sendEmailVerificationNotification(): void
    {
        if ($this->requiresEmailVerification()) {
            $this->notify(new VerifyEmail());
        }
    }

    public function sendPasswordResetNotification($token): void
    {
        $notification = $this->role === 'instructor' && ! $this->hasVerifiedEmail()
            ? new InstructorPasswordSetup($token)
            : new ResetPassword($token);

        $this->notify($notification);
    }

    public function instructorProfile(): HasOne
    {
        return $this->hasOne(InstructorProfile::class, 'user_id');
    }

    public function approvedInstructorProfiles(): HasMany
    {
        return $this->hasMany(InstructorProfile::class, 'approved_by');
    }

    public function courses(): HasMany
    {
        return $this->hasMany(Course::class, 'instructor_id');
    }

    public function publicCourseReviews(): HasManyThrough
    {
        return $this->hasManyThrough(Review::class, Course::class, 'instructor_id', 'course_id')
            ->where('courses.status', 'published')
            ->where('reviews.is_hidden', false)
            ->whereHas('student', fn ($student) => $student->withoutTrashed());
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class, 'student_id');
    }

    public function enrollments(): HasMany
    {
        return $this->hasMany(Enrollment::class, 'student_id');
    }

    public function submissions(): HasMany
    {
        return $this->hasMany(Submission::class, 'student_id');
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class, 'student_id');
    }

    public function reviewReports(): HasMany
    {
        return $this->hasMany(ReviewReport::class, 'reporter_id');
    }

    public function resolvedReviewReports(): HasMany
    {
        return $this->hasMany(ReviewReport::class, 'resolved_by');
    }

    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class, 'instructor_id');
    }
}
