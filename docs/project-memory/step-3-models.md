# Step 3: Eloquent models

Implemented on 2026-12-17. All 14 domain tables now have models, including the existing User model. Laravel infrastructure tables (sessions, password_reset_tokens, cache, cache_locks, jobs, job_batches, failed_jobs) use Laravel's built-in systems and do not require application models.

## Organization and commands

Models live in `server/app/Models` under `App\Models`. These entities are shared across instructor, student, and admin features, so they have one implementation rather than a separate model per role. Controllers, Form Requests, API Resources, and routes will be grouped by domain/role in later steps.

Run these equivalent scaffolding commands from `server`. The files already exist; do not regenerate them. User already existed and was updated directly, so no User generation command is needed.

```powershell
php artisan make:model Category
php artisan make:model InstructorProfile
php artisan make:model Course
php artisan make:model Lesson
php artisan make:model Resource
php artisan make:model Task
php artisan make:model Order
php artisan make:model Enrollment
php artisan make:model LessonProgress
php artisan make:model Submission
php artisan make:model Review
php artisan make:model ReviewReport
php artisan make:model Subscription
```

Use PHP 8.4.1+ for this checkout's installed dependencies. The default CLI currently uses PHP 8.3.36. No migration, factory, seeder, or controller generation is part of this step.

## How the models work

`$fillable` lists fields accepted by Eloquent's create(), fill(), and update(). It does not validate input, authorize a caller, or prevent direct property assignment. User permits name, email, password, avatar, and locale; role, status, verification timestamps, and deletion state require explicit trusted assignment. Remaining domain models list their schema's application fields for trusted backend use, including ownership and workflow fields. Future endpoints must pass explicitly selected validated fields and derive actor IDs, approval states, payment fields, grades, AI feedback, and moderation fields on the server. Never pass request()->all() into these models.

Casts convert JSON to arrays, flags to booleans, scores/positions/attempt numbers to integers, and business timestamps to Carbon date objects. Money and commission use decimal:2, which returns decimal strings rather than binary floating point numbers. Database enums remain strings to keep the first version simple; migrations constrain allowed values. created_at and updated_at are handled automatically by Eloquent; deleted_at is handled by SoftDeletes. Casts do not validate ranges or enforce business rules.

Passwords use Laravel's hashed cast. Passwords and remember tokens are hidden during serialization. Task.questions is hidden because it contains correct answers; backend code can still read the array. A future student TaskResource must explicitly return sanitized question prompts/options without answer keys; an authorized instructor resource can expose the full structure.

SoftDeletes is used only on User, Course, Lesson, and Task, matching their deleted_at columns. Normal queries and child collections omit archived records. Child-to-parent relationships use withTrashed() when the parent supports soft deletion, allowing orders, submissions, progress, and other retained records to resolve their historical context. This does not grant API access to archived data; policies and API Resources must control visibility. Soft deleting a parent does not recursively soft delete its children. Direct queries for lessons/tasks will need parent visibility and enrollment checks in later endpoints.

Every model uses HasFactory, ready for a later factories step. Only UserFactory exists at present; calling another model's factory() requires creating its factory first. No factories were generated here.

## File paths and short explanations

| File (relative to server) | Purpose and relationships |
| --- | --- |
| app/Models/User.php | Authenticatable account; one instructor profile; taught courses, student orders/enrollments/submissions/reviews, subscriptions, submitted reports, resolved reports, and approved instructor profiles. |
| app/Models/Category.php | Course classification; has many courses. |
| app/Models/InstructorProfile.php | Instructor biography and approval; belongs to the user and optional approving admin. |
| app/Models/Course.php | Course content/pricing; belongs to instructor/category and has lessons, orders, enrollments, and reviews. |
| app/Models/Lesson.php | Positioned course lesson; has resources, tasks, and progress records. |
| app/Models/Resource.php | Lesson attachment or link; belongs to a lesson. |
| app/Models/Task.php | Quiz/assignment with JSON questions; belongs to lesson and has submissions. |
| app/Models/Order.php | Payment attempt and financial snapshot; belongs to student/course, with an optional granting enrollment. |
| app/Models/Enrollment.php | Persistent course access; belongs to student/course and optional order, with many lesson progress records. |
| app/Models/LessonProgress.php | Completion record linking enrollment and lesson. Explicit table name lesson_progress avoids Eloquent pluralizing it as lesson_progresses. |
| app/Models/Submission.php | A numbered student attempt belonging to task and student; stores JSON answers and optional grade/feedback. |
| app/Models/Review.php | Student course review with moderation flag; has many reports. |
| app/Models/ReviewReport.php | Moderation report belonging to review, reporter, and optional resolver. |
| app/Models/Subscription.php | Instructor premium billing record; belongs to instructor. Entitlement rules remain a later service responsibility. |

Relationships specify nonstandard foreign keys explicitly, such as instructor_id, student_id, approved_by, and resolved_by. Review.instructor_id and Submission.quiz_id/assignment_id are intentionally absent, following the corrected migrations.

## Verification

`server/tests/Feature/ModelsTest.php` creates a complete learning/billing/moderation graph and checks every relationship in both directions, nested eager loading, free enrollment without an order, decimal/JSON/boolean/date casts, hashed passwords, protected User fields, hidden quiz keys, soft deletion, history lookup, and restoration. The existing migration tests are also included. Tests use SQLite in memory and do not change the application database; live MySQL behavior remains unverified.

Run from `server` with the installed Wamp runtime:

```powershell
& 'C:\wamp64\bin\php\php8.4.15\php.exe' -n -d extension_dir=C:\wamp64\bin\php\php8.4.15\ext -d extension=pdo_sqlite -d extension=mbstring -d extension=openssl vendor/phpunit/phpunit/phpunit tests/Feature/ModelsTest.php tests/Feature/DatabaseSchemaTest.php
```

No endpoints are added in this step, so there are no HTTP request/response examples yet. Authentication is the next planned step and has not been installed or changed here.

## Full model code

The following code is copied from the implementation files. Paths are relative to the repository root.

### server/app/Models/Category.php

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Category extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'slug',
    ];

    public function courses(): HasMany
    {
        return $this->hasMany(Course::class);
    }
}
```

### server/app/Models/Course.php

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Course extends Model
{
    use HasFactory;
    use SoftDeletes;

    protected $fillable = [
        'instructor_id',
        'category_id',
        'title',
        'slug',
        'description',
        'language',
        'level',
        'price',
        'currency',
        'intro_youtube_id',
        'status',
        'ai_review_note',
        'published_at',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'published_at' => 'datetime',
        ];
    }

    public function instructor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'instructor_id')->withTrashed();
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function lessons(): HasMany
    {
        return $this->hasMany(Lesson::class);
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    public function enrollments(): HasMany
    {
        return $this->hasMany(Enrollment::class);
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class);
    }
}
```

### server/app/Models/Enrollment.php

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Enrollment extends Model
{
    use HasFactory;

    protected $fillable = [
        'student_id',
        'course_id',
        'order_id',
        'status',
        'enrolled_at',
        'completed_at',
        'revoked_at',
    ];

    protected function casts(): array
    {
        return [
            'enrolled_at' => 'datetime',
            'completed_at' => 'datetime',
            'revoked_at' => 'datetime',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id')->withTrashed();
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class)->withTrashed();
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function lessonProgress(): HasMany
    {
        return $this->hasMany(LessonProgress::class);
    }
}
```

### server/app/Models/InstructorProfile.php

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InstructorProfile extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'headline',
        'bio',
        'portfolio_url',
        'approval_status',
        'approved_by',
        'approved_at',
    ];

    protected function casts(): array
    {
        return [
            'approved_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id')->withTrashed();
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by')->withTrashed();
    }
}
```

### server/app/Models/Lesson.php

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Lesson extends Model
{
    use HasFactory;
    use SoftDeletes;

    protected $fillable = [
        'course_id',
        'title',
        'youtube_id',
        'content',
        'position',
    ];

    protected function casts(): array
    {
        return [
            'position' => 'integer',
        ];
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class)->withTrashed();
    }

    public function resources(): HasMany
    {
        return $this->hasMany(Resource::class);
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }

    public function lessonProgress(): HasMany
    {
        return $this->hasMany(LessonProgress::class);
    }
}
```

### server/app/Models/LessonProgress.php

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LessonProgress extends Model
{
    use HasFactory;

    protected $table = 'lesson_progress';

    protected $fillable = [
        'enrollment_id',
        'lesson_id',
        'completed_at',
    ];

    protected function casts(): array
    {
        return [
            'completed_at' => 'datetime',
        ];
    }

    public function enrollment(): BelongsTo
    {
        return $this->belongsTo(Enrollment::class);
    }

    public function lesson(): BelongsTo
    {
        return $this->belongsTo(Lesson::class)->withTrashed();
    }
}
```

### server/app/Models/Order.php

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Order extends Model
{
    use HasFactory;

    protected $fillable = [
        'student_id',
        'course_id',
        'amount',
        'currency',
        'commission_rate',
        'platform_fee',
        'instructor_earning',
        'stripe_session_id',
        'stripe_payment_intent_id',
        'status',
        'completed_at',
        'refunded_at',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'commission_rate' => 'decimal:2',
            'platform_fee' => 'decimal:2',
            'instructor_earning' => 'decimal:2',
            'completed_at' => 'datetime',
            'refunded_at' => 'datetime',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id')->withTrashed();
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class)->withTrashed();
    }

    public function enrollment(): HasOne
    {
        return $this->hasOne(Enrollment::class);
    }
}
```

### server/app/Models/Resource.php

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Resource extends Model
{
    use HasFactory;

    protected $fillable = [
        'lesson_id',
        'title',
        'file_url',
    ];

    public function lesson(): BelongsTo
    {
        return $this->belongsTo(Lesson::class)->withTrashed();
    }
}
```

### server/app/Models/Review.php

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Review extends Model
{
    use HasFactory;

    protected $fillable = [
        'student_id',
        'course_id',
        'rating',
        'comment',
        'is_hidden',
    ];

    protected function casts(): array
    {
        return [
            'rating' => 'integer',
            'is_hidden' => 'boolean',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id')->withTrashed();
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class)->withTrashed();
    }

    public function reports(): HasMany
    {
        return $this->hasMany(ReviewReport::class);
    }
}
```

### server/app/Models/ReviewReport.php

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReviewReport extends Model
{
    use HasFactory;

    protected $fillable = [
        'review_id',
        'reporter_id',
        'reason',
        'status',
        'resolved_by',
        'resolved_at',
    ];

    protected function casts(): array
    {
        return [
            'resolved_at' => 'datetime',
        ];
    }

    public function review(): BelongsTo
    {
        return $this->belongsTo(Review::class);
    }

    public function reporter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reporter_id')->withTrashed();
    }

    public function resolver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'resolved_by')->withTrashed();
    }
}
```

### server/app/Models/Submission.php

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Submission extends Model
{
    use HasFactory;

    protected $fillable = [
        'task_id',
        'student_id',
        'attempt_number',
        'answers',
        'file_url',
        'ai_feedback',
        'grade',
        'status',
        'submitted_at',
        'graded_at',
    ];

    protected function casts(): array
    {
        return [
            'attempt_number' => 'integer',
            'answers' => 'array',
            'grade' => 'integer',
            'submitted_at' => 'datetime',
            'graded_at' => 'datetime',
        ];
    }

    public function task(): BelongsTo
    {
        return $this->belongsTo(Task::class)->withTrashed();
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id')->withTrashed();
    }
}
```

### server/app/Models/Subscription.php

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Subscription extends Model
{
    use HasFactory;

    protected $fillable = [
        'instructor_id',
        'plan',
        'stripe_customer_id',
        'stripe_subscription_id',
        'stripe_price_id',
        'stripe_session_id',
        'status',
        'starts_at',
        'current_period_ends_at',
        'ends_at',
        'cancel_at_period_end',
    ];

    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'current_period_ends_at' => 'datetime',
            'ends_at' => 'datetime',
            'cancel_at_period_end' => 'boolean',
        ];
    }

    public function instructor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'instructor_id')->withTrashed();
    }
}
```

### server/app/Models/Task.php

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Task extends Model
{
    use HasFactory;
    use SoftDeletes;

    protected $fillable = [
        'lesson_id',
        'title',
        'type',
        'instructions',
        'questions',
        'is_ai_generated',
        'due_at',
        'pass_score',
    ];

    protected $hidden = [
        'questions',
    ];

    protected function casts(): array
    {
        return [
            'questions' => 'array',
            'is_ai_generated' => 'boolean',
            'due_at' => 'datetime',
            'pass_score' => 'integer',
        ];
    }

    public function lesson(): BelongsTo
    {
        return $this->belongsTo(Lesson::class)->withTrashed();
    }

    public function submissions(): HasMany
    {
        return $this->hasMany(Submission::class);
    }
}
```

### server/app/Models/User.php

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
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
```
