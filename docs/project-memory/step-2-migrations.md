# Step 2: database migrations

Implemented on 2026-12-17. These decisions supersede the unresolved ERD questions in the original reference overview.

## Defaults and relationships

- One account role: student, instructor, or admin. Instructors may also enroll in other instructors' courses; later authorization must support this.
- Users start active, with English as the default locale; Arabic is also supported. Course language uses a language code and can support additional languages.
- All instructor foreign keys reference users. Approved instructor status will be enforced through policies/services, not a foreign key.
- Categories have a name and unique slug. Every course belongs to one category.
- Courses start as drafts. Levels: beginner, intermediate, advanced, all_levels. Soft deletion archives users, courses, lessons, and tasks once the corresponding models use SoftDeletes.
- Currency defaults to USD. Monetary values use DECIMAL(12,2); commission percentages use DECIMAL(5,2). The initial commission is 20%. The payment service must calculate and snapshot fees, enforce nonnegative amounts and 0-100 commission, and make platform_fee + instructor_earning equal amount. This schema assumes currencies with two decimal places.
- An order is a checkout attempt for one course. Failed attempts and later purchases can coexist. Stripe identifiers are nullable until created and unique when supplied.
- An enrollment is a student's persistent course access record, unique per student/course. Free courses have no order. A paid enrollment links to its granting order; refund handling will revoke access, and a later repurchase can update that link while old orders remain retained.
- Progress belongs to an enrollment, independently of payment, with one row per lesson. The API must check that the lesson belongs to the enrolled course.
- Tasks are quizzes or assignments. Submissions reference task_id, with numbered repeat attempts. Scores use a 0-100 scale; pass_score defaults to 60. Due dates are optional. Later validation must enforce score ranges and positive attempt numbers.
- Quiz questions are stored in tasks.questions JSON for the first version. Each question has id, type (multiple_choice or written), prompt, points, optional options (id/text), and optional correct_option_id. Multiple choice uses one correct answer; written answers require instructor grading initially. Submission answers map question IDs to selected option IDs or written text. Only trusted instructor/admin responses may contain answer keys. Changing a task after submissions must be prevented or versioned in the service layer.
- Reviews are course reviews only, one per student/course, with rating 1-5. Later policies must require active/completed enrollment. Reports are separate records, one per reporter/review; moderation can resolve or dismiss them.
- Subscriptions are recurring instructor premium memberships. Premium does not grant course enrollment. Historical subscriptions are retained; one active premium membership per instructor must be enforced by the billing service. Premium benefits and Stripe price configuration remain disabled/unconfigured until billing implementation; no paid feature is enabled by these migrations.
- Subscription entitlement will depend on status and dates rather than an is_premium flag. Trialing/active states may grant entitlement; past_due does not by default. ends_at is the actual entitlement cutoff; current_period_ends_at tracks the billing period.
- All new tables have created_at and updated_at. Learning and financial parent records generally restrict permanent deletion. Resources and review reports cascade when their parent is permanently deleted. Approver/resolver references become null if those accounts can be permanently deleted.
- Foreign keys guarantee record existence, not business eligibility. Policies/Form Requests/services must also enforce ownership, allowed state transitions, instructor approval, enrollment/order student-course consistency, membership eligibility, and protected fields. These belong to later steps.

## Migration order

The existing users/password reset/session, cache, and jobs migrations run first and are unchanged. The new files then run in filename order:

1. Extend users (additive, works with an existing users table).
2. Categories.
3. Instructor profiles.
4. Courses.
5. Lessons.
6. Resources.
7. Tasks.
8. Orders.
9. Enrollments.
10. Lesson progress.
11. Submissions.
12. Reviews.
13. Review reports.
14. Subscriptions.

Each down() reverses its own migration. Laravel rolls the batch back in reverse dependency order.

## Artisan commands

Files are already created. These are the equivalent scaffolding commands, run from server; do not regenerate duplicates:

```powershell
php artisan make:migration add_profile_fields_to_users --table=users
php artisan make:migration create_categories_table
php artisan make:migration create_instructor_profiles_table
php artisan make:migration create_courses_table
php artisan make:migration create_lessons_table
php artisan make:migration create_resources_table
php artisan make:migration create_tasks_table
php artisan make:migration create_orders_table
php artisan make:migration create_enrollments_table
php artisan make:migration create_lesson_progress_table
php artisan make:migration create_submissions_table
php artisan make:migration create_reviews_table
php artisan make:migration create_review_reports_table
php artisan make:migration create_subscriptions_table
```

Configure the local .env with DB_CONNECTION=mysql and your DB_HOST, DB_PORT, DB_DATABASE, DB_USERNAME, and DB_PASSWORD. Create that database in MySQL first. No local database settings were changed by this step.

```powershell
php artisan config:clear
php artisan migrate --pretend
php artisan migrate
php artisan migrate:status
```

Use `php artisan migrate:rollback --pretend` to review rollback SQL. An actual rollback removes the affected tables/data; do not run it against data you need to retain.

## Verification

Three isolated SQLite in-memory integration tests exercise all migrations up and down and verify enrollment uniqueness, submission foreign keys, and preservation of purchase history. MySQL services were stopped, so live MySQL execution has not been verified. No application database was migrated or reset.

The default CLI PHP is 8.3.36, but the installed vendor dependencies require PHP >= 8.4.1. Verification used the existing Wamp PHP 8.4.15 executable with extensions enabled for that process only. No dependencies, global PHP configuration, or services were changed.

Run the focused test suite from server:

```powershell
& 'C:\wamp64\bin\php\php8.4.15\php.exe' -n -d extension_dir=C:\wamp64\bin\php\php8.4.15\ext -d extension=pdo_sqlite -d extension=mbstring -d extension=openssl vendor/phpunit/phpunit/phpunit tests/Feature/DatabaseSchemaTest.php
```

For the Artisan commands above, use PHP 8.4.1+ with pdo_mysql, mbstring, and required application extensions enabled. If using the current Wamp executable without a configured php.ini, use this prefix in place of `php`:

```powershell
& 'C:\wamp64\bin\php\php8.4.15\php.exe' -n -d extension_dir=C:\wamp64\bin\php\php8.4.15\ext -d extension=pdo_mysql -d extension=mbstring -d extension=openssl artisan migrate --pretend
```

## Full migration code

The following code is copied from the implementation files in dependency order. Paths are relative to the repository root.

### server/database/migrations/2026_12_17_000001_add_profile_fields_to_users.php

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->enum('role', ['student', 'instructor', 'admin'])->default('student')->index();
            $table->enum('status', ['active', 'suspended'])->default('active')->index();
            $table->string('avatar')->nullable();
            $table->enum('locale', ['en', 'ar'])->default('en');
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropSoftDeletes();
            $table->dropIndex(['role']);
            $table->dropIndex(['status']);
            $table->dropColumn(['role', 'status', 'avatar', 'locale']);
        });
    }
};
```

### server/database/migrations/2026_12_17_000002_create_categories_table.php

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::create('categories', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('categories');
    }
};
```

### server/database/migrations/2026_12_17_000003_create_instructor_profiles_table.php

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::create('instructor_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->restrictOnDelete();
            $table->string('headline')->nullable();
            $table->text('bio')->nullable();
            $table->string('portfolio_url', 2048)->nullable();
            $table->enum('approval_status', ['pending', 'approved', 'rejected'])->default('pending')->index();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('instructor_profiles');
    }
};
```

### server/database/migrations/2026_12_17_000004_create_courses_table.php

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::create('courses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('instructor_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('category_id')->constrained()->restrictOnDelete();
            $table->string('title');
            $table->string('slug')->unique();
            $table->text('description');
            $table->string('language', 10)->default('en');
            $table->enum('level', ['beginner', 'intermediate', 'advanced', 'all_levels'])->default('beginner');
            $table->decimal('price', 12, 2)->default(0);
            $table->char('currency', 3)->default('USD');
            $table->string('intro_youtube_id')->nullable();
            $table->enum('status', ['draft', 'pending_review', 'published', 'rejected', 'archived'])->default('draft')->index();
            $table->text('ai_review_note')->nullable();
            $table->timestamp('published_at')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('courses');
    }
};
```

### server/database/migrations/2026_12_17_000005_create_lessons_table.php

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::create('lessons', function (Blueprint $table) {
            $table->id();
            $table->foreignId('course_id')->constrained()->restrictOnDelete();
            $table->string('title');
            $table->string('youtube_id')->nullable();
            $table->longText('content')->nullable();
            $table->unsignedInteger('position');
            $table->timestamps();
            $table->softDeletes();
            $table->unique(['course_id', 'position']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lessons');
    }
};
```

### server/database/migrations/2026_12_17_000006_create_resources_table.php

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::create('resources', function (Blueprint $table) {
            $table->id();
            $table->foreignId('lesson_id')->constrained()->cascadeOnDelete();
            $table->string('title');
            $table->string('file_url', 2048);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('resources');
    }
};
```

### server/database/migrations/2026_12_17_000007_create_tasks_table.php

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::create('tasks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('lesson_id')->constrained()->restrictOnDelete();
            $table->string('title');
            $table->enum('type', ['quiz', 'assignment']);
            $table->text('instructions')->nullable();
            $table->json('questions')->nullable();
            $table->boolean('is_ai_generated')->default(false);
            $table->timestamp('due_at')->nullable();
            $table->unsignedTinyInteger('pass_score')->default(60);
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tasks');
    }
};
```

### server/database/migrations/2026_12_17_000008_create_orders_table.php

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('course_id')->constrained()->restrictOnDelete();
            $table->decimal('amount', 12, 2);
            $table->char('currency', 3)->default('USD');
            $table->decimal('commission_rate', 5, 2)->default(20);
            $table->decimal('platform_fee', 12, 2);
            $table->decimal('instructor_earning', 12, 2);
            $table->string('stripe_session_id')->nullable()->unique();
            $table->string('stripe_payment_intent_id')->nullable()->unique();
            $table->enum('status', ['pending', 'completed', 'failed', 'cancelled', 'refunded'])->default('pending')->index();
            $table->timestamp('completed_at')->nullable();
            $table->timestamp('refunded_at')->nullable();
            $table->timestamps();
            $table->index(['student_id', 'course_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('orders');
    }
};
```

### server/database/migrations/2026_12_17_000009_create_enrollments_table.php

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::create('enrollments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('course_id')->constrained()->restrictOnDelete();
            $table->foreignId('order_id')->nullable()->unique()->constrained()->restrictOnDelete();
            $table->enum('status', ['active', 'completed', 'revoked'])->default('active')->index();
            $table->timestamp('enrolled_at')->useCurrent();
            $table->timestamp('completed_at')->nullable();
            $table->timestamp('revoked_at')->nullable();
            $table->timestamps();
            $table->unique(['student_id', 'course_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('enrollments');
    }
};
```

### server/database/migrations/2026_12_17_000010_create_lesson_progress_table.php

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::create('lesson_progress', function (Blueprint $table) {
            $table->id();
            $table->foreignId('enrollment_id')->constrained()->restrictOnDelete();
            $table->foreignId('lesson_id')->constrained()->restrictOnDelete();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();
            $table->unique(['enrollment_id', 'lesson_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lesson_progress');
    }
};
```

### server/database/migrations/2026_12_17_000011_create_submissions_table.php

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::create('submissions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('task_id')->constrained()->restrictOnDelete();
            $table->foreignId('student_id')->constrained('users')->restrictOnDelete();
            $table->unsignedInteger('attempt_number')->default(1);
            $table->json('answers')->nullable();
            $table->string('file_url', 2048)->nullable();
            $table->text('ai_feedback')->nullable();
            $table->unsignedTinyInteger('grade')->nullable();
            $table->enum('status', ['submitted', 'graded'])->default('submitted')->index();
            $table->timestamp('submitted_at')->useCurrent();
            $table->timestamp('graded_at')->nullable();
            $table->timestamps();
            $table->unique(['task_id', 'student_id', 'attempt_number']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('submissions');
    }
};
```

### server/database/migrations/2026_12_17_000012_create_reviews_table.php

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::create('reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('course_id')->constrained()->restrictOnDelete();
            $table->unsignedTinyInteger('rating');
            $table->text('comment')->nullable();
            $table->boolean('is_hidden')->default(false);
            $table->timestamps();
            $table->unique(['student_id', 'course_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reviews');
    }
};
```

### server/database/migrations/2026_12_17_000013_create_review_reports_table.php

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::create('review_reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('review_id')->constrained()->cascadeOnDelete();
            $table->foreignId('reporter_id')->constrained('users')->restrictOnDelete();
            $table->text('reason');
            $table->enum('status', ['pending', 'resolved', 'dismissed'])->default('pending')->index();
            $table->foreignId('resolved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();
            $table->unique(['review_id', 'reporter_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('review_reports');
    }
};
```

### server/database/migrations/2026_12_17_000014_create_subscriptions_table.php

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::create('subscriptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('instructor_id')->constrained('users')->restrictOnDelete();
            $table->string('plan')->default('premium');
            $table->string('stripe_customer_id')->nullable()->index();
            $table->string('stripe_subscription_id')->nullable()->unique();
            $table->string('stripe_price_id')->nullable();
            $table->string('stripe_session_id')->nullable()->unique();
            $table->enum('status', ['pending', 'trialing', 'active', 'past_due', 'cancelled', 'expired'])->default('pending')->index();
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('current_period_ends_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->boolean('cancel_at_period_end')->default(false);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('subscriptions');
    }
};
```

