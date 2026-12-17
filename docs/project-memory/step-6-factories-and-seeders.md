# Laravel factories and demo seeders

The demo dataset covers all 14 application tables. It connects instructor accounts to courses, learners to enrollments and progress, attempts to tasks, and course orders to paid access and revenue summaries.

## Run the seeders

Use a local development database configured in `server/.env` with `APP_ENV=local`. Use the PHP executable that matches the checkout's installed dependencies. The verification below used Wamp PHP 8.4.15. From `server`, run the migration and seeder command.

```powershell
rtk proxy php artisan migrate --seed
```

If the database is already migrated, seed all demo fixtures or just the login accounts:

```powershell
rtk proxy php artisan db:seed
rtk proxy php artisan db:seed --class=DemoDataSeeder
rtk proxy php artisan db:seed --class=DemoAccountsSeeder
rtk proxy php artisan test --filter=DemoDataTest
```

`DatabaseSeeder` calls `DemoDataSeeder`, which seeds the accounts first. All demo seeders require the `local` or `testing` environment. Reruns reuse demo records by their stable fixture keys. They preserve edits to existing records and their dates. For a clean sample with new dates, use a separate empty development database and run `migrate --seed` there. The example URLs point to placeholder files, and the sample billing records represent local database history.

## Demo accounts

All of these accounts have the local demo password `DemoAccess2026!` on first creation.

| Email | Use |
| --- | --- |
| `admin@trenedu.test` | Review reports and instructors, manage users, and view platform totals. |
| `instructor@trenedu.test` | Approved course owner with a grading queue, recorded earnings, and a seeded premium subscription. |
| `instructor.sandbox@trenedu.test` | Another approved owner with no existing subscription, for testing access boundaries or starting fresh sandbox Billing. |
| `instructor.pending@trenedu.test` | Pending profile in the admin approval queue. |
| `instructor.rejected@trenedu.test` | Rejected profile with feedback and a resubmission path. |
| `student@trenedu.test` | Active verified learner with free and paid access, progress, quiz history, and a refund-revoked enrollment. |
| `student.second@trenedu.test` | Active verified learner with a completed course and an assignment waiting for grading. |
| `student.new@trenedu.test` | Active verified learner without enrollments, useful for testing enrollment and Checkout. |
| `student.unverified@trenedu.test` | Account for testing the student email verification requirement. |
| `student.suspended@trenedu.test` | Account for testing blocked login and reactivation. |

### Try the APIs

1. Browse `GET /api/courses` as a guest. Open `GET /api/courses/demo-laravel-api-foundations` and note the course ID.
2. Use a [Sanctum session](step-4-authentication.md) to log in as `student@trenedu.test`. Read `GET /api/student/dashboard`, then `GET /api/student/courses/{course}/lessons` with the course ID. The free course has one completed lesson and one open lesson. The learner can also see their paid React course and filter their separate enrollment history.
3. Log in as `instructor@trenedu.test`. Open `GET /api/instructor/dashboard`, then use the pending submission's IDs with the [grading endpoint](step-5-submissions.md). This account also has a local active premium record for testing the subscriptions read API.
4. Log in as `admin@trenedu.test`. Check `GET /api/admin/dashboard`, `GET /api/admin/review-reports`, and `GET /api/admin/instructor-profiles?approval_status=pending`.
5. For a real sandbox Checkout, use `student.new@trenedu.test` with a published paid course such as `demo-practical-mysql-for-laravel` and follow the [course orders setup](step-5-orders.md). For sandbox subscription Checkout, use `instructor.sandbox@trenedu.test` and the [Stripe Billing setup](step-5-subscriptions.md). The demo seeders make no Stripe calls and send no setup or verification emails.

Laravel manages sessions, password-reset records, personal access tokens, cache entries, queue jobs and batches, and failed jobs. Use the login and password flows to exercise authentication storage and Laravel's job and cache APIs to exercise runtime storage. Laravel tracks its own migrations.

## Scaffold commands and source locations

The classes already exist. These Artisan commands show how to scaffold the files.

```powershell
rtk proxy php artisan make:factory CategoryFactory --model=Category
rtk proxy php artisan make:factory InstructorProfileFactory --model=InstructorProfile
rtk proxy php artisan make:factory CourseFactory --model=Course
rtk proxy php artisan make:factory LessonFactory --model=Lesson
rtk proxy php artisan make:factory ResourceFactory --model=Resource
rtk proxy php artisan make:factory TaskFactory --model=Task
rtk proxy php artisan make:factory OrderFactory --model=Order
rtk proxy php artisan make:factory EnrollmentFactory --model=Enrollment
rtk proxy php artisan make:factory LessonProgressFactory --model=LessonProgress
rtk proxy php artisan make:factory SubmissionFactory --model=Submission
rtk proxy php artisan make:factory ReviewFactory --model=Review
rtk proxy php artisan make:factory ReviewReportFactory --model=ReviewReport
rtk proxy php artisan make:factory SubscriptionFactory --model=Subscription
rtk proxy php artisan make:seeder DemoAccountsSeeder
rtk proxy php artisan make:seeder DemoDataSeeder
rtk proxy php artisan make:test Database/DemoDataTest
```

| File under `server` | Purpose |
| --- | --- |
| `database/factories/UserFactory.php` | Adds admin, instructor, approved instructor, and suspended states to the existing factory. |
| `database/factories/CategoryFactory.php`, `InstructorProfileFactory.php`, `CourseFactory.php` | Build category, approval, and course fixtures. |
| `database/factories/LessonFactory.php`, `ResourceFactory.php`, `TaskFactory.php` | Build lesson content, resource links, assignments, and quizzes. |
| `database/factories/OrderFactory.php`, `EnrollmentFactory.php`, `LessonProgressFactory.php` | Link payments to the correct learner and course, with consistent progress relationships. |
| `database/factories/SubmissionFactory.php`, `ReviewFactory.php`, `ReviewReportFactory.php`, `SubscriptionFactory.php` | Build attempts, moderation records, and billing state fixtures. |
| `database/seeders/DatabaseSeeder.php` | Default Artisan entry point. |
| `database/seeders/DemoAccountsSeeder.php` | Creates repeatable login and instructor approval scenarios. |
| `database/seeders/DemoDataSeeder.php` | Seeds the linked catalog, commerce, learning, and moderation examples. |
| `tests/Feature/Database/DemoDataTest.php` | Checks seeded APIs, reruns, factory relationships, and the environment restriction. |

## Use factories in tests or Tinker

For a published course with an approved instructor, three lessons with unique positions, and a learner with progress:

```php
$course = \App\Models\Course::factory()->published()->create();
$lessons = \App\Models\Lesson::factory()->count(3)->for($course)
    ->sequence(fn (\Illuminate\Database\Eloquent\Factories\Sequence $step) => ['position' => $step->index + 1])
    ->create();
$enrollment = \App\Models\Enrollment::factory()->for($course)->create();
\App\Models\LessonProgress::factory()->for($enrollment)->for($lessons->first())->create();
```

For a paid enrollment backed by a completed order, the enrollment gets its learner and course IDs from the order:

```php
$course = \App\Models\Course::factory()->published()->paid('24.99')->create();
$order = \App\Models\Order::factory()->for($course)->completed()->create();
$enrollment = \App\Models\Enrollment::factory()->forOrder($order)->create();
```

Factories create required parents when none are supplied. When attaching several child rows to an existing parent, use a sequence for unique lesson positions or repeated attempt numbers. When creating fixtures for explicitly chosen paid courses, link an order before granting access.

## Full code

These snapshots contain the factories, seeders, and API fixture tests.

### `server/database/factories/CategoryFactory.php`

```php
<?php

namespace Database\Factories;

use App\Models\Category;
use Illuminate\Support\Str;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Category>
 */
class CategoryFactory extends Factory
{
    public function definition(): array
    {
        $name = fake()->words(2, true);

        return [
            'name' => ucfirst($name),
            'slug' => Str::slug($name).'-'.Str::uuid(),
        ];
    }
}
```

### `server/database/factories/CourseFactory.php`

```php
<?php

namespace Database\Factories;

use App\Models\Course;
use Illuminate\Support\Str;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Course>
 */
class CourseFactory extends Factory
{
    public function definition(): array
    {
        $title = fake()->words(4, true);

        return [
            'instructor_id' => UserFactory::new()->approvedInstructor(),
            'category_id' => CategoryFactory::new(),
            'title' => ucfirst($title),
            'slug' => Str::slug($title).'-'.Str::uuid(),
            'description' => fake()->paragraph(3),
            'language' => 'en',
            'level' => 'beginner',
            'price' => '0.00',
            'currency' => 'USD',
            'status' => 'draft',
        ];
    }

    public function published(): static
    {
        return $this->state(['status' => 'published', 'published_at' => now()]);
    }

    public function paid(string $price = '49.00'): static
    {
        return $this->state(['price' => $price]);
    }
}
```

### `server/database/factories/EnrollmentFactory.php`

```php
<?php

namespace Database\Factories;

use App\Models\Enrollment;
use App\Models\Order;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Enrollment>
 */
class EnrollmentFactory extends Factory
{
    public function definition(): array
    {
        return [
            'student_id' => UserFactory::new(),
            'course_id' => CourseFactory::new()->published(),
            'status' => 'active',
            'enrolled_at' => now()->subDays(7),
        ];
    }

    public function completed(): static
    {
        return $this->state(['status' => 'completed', 'completed_at' => now(), 'revoked_at' => null]);
    }

    public function revoked(string $reason = 'admin'): static
    {
        return $this->state(['status' => 'revoked', 'revoked_at' => now(), 'revocation_reason' => $reason]);
    }

    public function forOrder(Order $order): static
    {
        return $this->state([
            'order_id' => $order->id,
            'student_id' => $order->student_id,
            'course_id' => $order->course_id,
            'enrolled_at' => $order->completed_at ?? now(),
        ]);
    }
}
```

### `server/database/factories/InstructorProfileFactory.php`

```php
<?php

namespace Database\Factories;

use App\Models\InstructorProfile;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<InstructorProfile>
 */
class InstructorProfileFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => UserFactory::new()->instructor(),
            'headline' => fake()->jobTitle(),
            'bio' => fake()->paragraph(),
            'portfolio_url' => 'https://example.com/portfolio',
            'approval_status' => 'pending',
        ];
    }

    public function approved(?User $approver = null): static
    {
        return $this->state([
            'approval_status' => 'approved',
            'approved_by' => $approver?->id ?? UserFactory::new()->admin(),
            'approved_at' => now(),
            'rejection_reason' => null,
        ]);
    }

    public function rejected(): static
    {
        return $this->state([
            'approval_status' => 'rejected',
            'approved_by' => null,
            'approved_at' => null,
            'rejection_reason' => 'Please include a portfolio example that demonstrates your teaching experience.',
        ]);
    }
}
```

### `server/database/factories/LessonFactory.php`

```php
<?php

namespace Database\Factories;

use App\Models\Lesson;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Lesson>
 */
class LessonFactory extends Factory
{
    public function definition(): array
    {
        return [
            'course_id' => CourseFactory::new(),
            'title' => ucfirst(fake()->words(3, true)),
            'content' => fake()->paragraph(3),
            'position' => 1,
        ];
    }
}
```

### `server/database/factories/LessonProgressFactory.php`

```php
<?php

namespace Database\Factories;

use App\Models\Enrollment;
use App\Models\LessonProgress;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<LessonProgress>
 */
class LessonProgressFactory extends Factory
{
    public function definition(): array
    {
        return [
            'enrollment_id' => EnrollmentFactory::new(),
            'lesson_id' => function (array $attributes): int {
                $course = Enrollment::query()->findOrFail($attributes['enrollment_id'])->course;
                $lesson = $course->lessons()->orderBy('position')->first();
                if ($lesson === null) {
                    $position = (int) $course->lessons()->withTrashed()->max('position') + 1;
                    $lesson = LessonFactory::new()->for($course)->create(['position' => $position]);
                }

                return $lesson->id;
            },
            'completed_at' => now(),
        ];
    }

    public function incomplete(): static
    {
        return $this->state(['completed_at' => null]);
    }
}
```

### `server/database/factories/OrderFactory.php`

```php
<?php

namespace Database\Factories;

use App\Models\Order;
use App\Models\Course;
use Brick\Math\BigDecimal;
use Brick\Math\RoundingMode;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Order>
 */
class OrderFactory extends Factory
{
    public function definition(): array
    {
        return [
            'student_id' => UserFactory::new(),
            'course_id' => CourseFactory::new()->published()->paid(),
            'amount' => fn (array $attributes) => Course::withTrashed()->findOrFail($attributes['course_id'])->price,
            'currency' => fn (array $attributes) => Course::withTrashed()->findOrFail($attributes['course_id'])->currency,
            'commission_rate' => '20.00',
            'platform_fee' => fn (array $attributes) => (string) BigDecimal::of($attributes['amount'])
                ->multipliedBy($attributes['commission_rate'])->dividedBy(100, 2, RoundingMode::HalfUp),
            'instructor_earning' => fn (array $attributes) => (string) BigDecimal::of($attributes['amount'])
                ->minus($attributes['platform_fee'])->toScale(2),
            'status' => 'pending',
        ];
    }

    public function completed(): static
    {
        return $this->state(['status' => 'completed', 'completed_at' => now(), 'refunded_at' => null]);
    }

    public function refunded(): static
    {
        return $this->state([
            'status' => 'refunded',
            'completed_at' => now()->subDay(),
            'refunded_at' => now(),
        ]);
    }
}
```

### `server/database/factories/ResourceFactory.php`

```php
<?php

namespace Database\Factories;

use App\Models\Resource;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Resource>
 */
class ResourceFactory extends Factory
{
    public function definition(): array
    {
        return [
            'lesson_id' => LessonFactory::new(),
            'title' => ucfirst(fake()->words(3, true)),
            'file_url' => 'https://example.com/resources/worksheet.pdf',
        ];
    }
}
```

### `server/database/factories/ReviewFactory.php`

```php
<?php

namespace Database\Factories;

use App\Models\Review;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Review>
 */
class ReviewFactory extends Factory
{
    public function definition(): array
    {
        return [
            'student_id' => UserFactory::new(),
            'course_id' => CourseFactory::new()->published(),
            'rating' => fake()->numberBetween(3, 5),
            'comment' => 'The exercises helped me apply the material.',
            'is_hidden' => false,
        ];
    }

    public function configure(): static
    {
        return $this->afterCreating(function (Review $review): void {
            $course = $review->course;
            if ($course->status === 'published' && $course->price === '0.00') {
                $course->enrollments()->firstOrCreate(['student_id' => $review->student_id]);
            }
        });
    }

    public function hidden(): static
    {
        return $this->state(['is_hidden' => true]);
    }
}
```

### `server/database/factories/ReviewReportFactory.php`

```php
<?php

namespace Database\Factories;

use App\Models\ReviewReport;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ReviewReport>
 */
class ReviewReportFactory extends Factory
{
    public function definition(): array
    {
        return [
            'review_id' => ReviewFactory::new(),
            'reporter_id' => UserFactory::new(),
            'reason' => 'Please check whether this review is relevant to the course.',
            'status' => 'pending',
        ];
    }

    public function configure(): static
    {
        return $this->afterCreating(function (ReviewReport $report): void {
            $course = $report->review->course;
            if ($course->status === 'published' && $course->price === '0.00' && $course->instructor_id !== $report->reporter_id) {
                $course->enrollments()->firstOrCreate(['student_id' => $report->reporter_id]);
            }
        });
    }

    public function resolved(?User $resolver = null): static
    {
        return $this->state([
            'status' => 'resolved',
            'resolved_by' => $resolver?->id ?? UserFactory::new()->admin(),
            'resolved_at' => now(),
        ]);
    }

    public function dismissed(?User $resolver = null): static
    {
        return $this->resolved($resolver)->state(['status' => 'dismissed']);
    }
}
```

### `server/database/factories/SubmissionFactory.php`

```php
<?php

namespace Database\Factories;

use App\Models\Submission;
use App\Models\Task;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Submission>
 */
class SubmissionFactory extends Factory
{
    public function definition(): array
    {
        return [
            'task_id' => TaskFactory::new(),
            'student_id' => UserFactory::new(),
            'attempt_number' => 1,
            'answers' => function (array $attributes): array {
                $task = Task::withTrashed()->findOrFail($attributes['task_id']);
                if ($task->type === 'assignment') {
                    return ['text' => 'I implemented the example and checked the expected response.'];
                }

                return collect($task->questions)->mapWithKeys(fn (array $question) => [
                    $question['id'] => $question['type'] === 'multiple_choice'
                        ? $question['correct_option_id']
                        : 'I would verify the behavior with an integration test.',
                ])->all();
            },
            'status' => 'submitted',
            'submitted_at' => now(),
        ];
    }

    public function configure(): static
    {
        return $this->afterCreating(function (Submission $submission): void {
            $course = $submission->task->lesson->course;
            if ($course->status === 'published' && $course->price === '0.00') {
                $course->enrollments()->firstOrCreate(['student_id' => $submission->student_id]);
            }
        });
    }

    public function graded(int $grade = 85): static
    {
        return $this->state(['status' => 'graded', 'grade' => $grade, 'graded_at' => now()]);
    }
}
```

### `server/database/factories/SubscriptionFactory.php`

```php
<?php

namespace Database\Factories;

use App\Models\Subscription;
use Illuminate\Support\Str;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Subscription>
 */
class SubscriptionFactory extends Factory
{
    public function definition(): array
    {
        return [
            'instructor_id' => UserFactory::new()->approvedInstructor(),
            'plan' => 'premium_monthly',
            'status' => 'pending',
            'cancel_at_period_end' => false,
        ];
    }

    public function premiumActive(): static
    {
        $ends = now()->addWeeks(3);

        return $this->state([
            'status' => 'active',
            'starts_at' => now()->subWeek(),
            'current_period_ends_at' => $ends,
            'paid_through_at' => $ends,
            'paid_invoice_id' => 'demo_invoice_'.Str::uuid(),
        ]);
    }
}
```

### `server/database/factories/TaskFactory.php`

```php
<?php

namespace Database\Factories;

use App\Models\Task;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Task>
 */
class TaskFactory extends Factory
{
    public function definition(): array
    {
        return [
            'lesson_id' => LessonFactory::new()->for(CourseFactory::new()->published()),
            'title' => 'Apply the lesson concepts',
            'type' => 'assignment',
            'instructions' => 'Share a short explanation and a working example.',
            'questions' => null,
            'is_ai_generated' => false,
            'due_at' => now()->addWeek(),
            'pass_score' => 60,
        ];
    }

    public function quiz(bool $withWrittenQuestion = false): static
    {
        $questions = [[
            'id' => 'q1',
            'type' => 'multiple_choice',
            'prompt' => 'Which HTTP status indicates that a resource was created?',
            'points' => 2,
            'options' => [['id' => 'a', 'text' => '200'], ['id' => 'b', 'text' => '201']],
            'correct_option_id' => 'b',
        ]];

        if ($withWrittenQuestion) {
            $questions[] = [
                'id' => 'q2',
                'type' => 'written',
                'prompt' => 'Explain how you would verify the result in an API test.',
                'points' => 3,
            ];
        }

        return $this->state([
            'title' => 'Check your understanding',
            'type' => 'quiz',
            'instructions' => 'Answer each question before submitting.',
            'questions' => $questions,
        ]);
    }
}
```

### `server/database/factories/UserFactory.php`

```php
<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    /**
     * The current password being used by the factory.
     */
    protected static ?string $password;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'role' => 'student',
            'status' => 'active',
            'locale' => 'en',
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make('password'),
            'remember_token' => Str::random(10),
        ];
    }

    /**
     * Indicate that the model's email address should be unverified.
     */
    public function unverified(): static
    {
        return $this->state(fn (array $attributes) => [
            'email_verified_at' => null,
        ]);
    }

    public function admin(): static
    {
        return $this->state(['role' => 'admin']);
    }

    public function instructor(): static
    {
        return $this->state(['role' => 'instructor']);
    }

    public function approvedInstructor(): static
    {
        return $this->instructor()->has(InstructorProfileFactory::new()->approved(), 'instructorProfile');
    }

    public function suspended(): static
    {
        return $this->state(['status' => 'suspended']);
    }
}
```

### `server/database/seeders/DatabaseSeeder.php`

```php
<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call(DemoDataSeeder::class);
    }
}
```

### `server/database/seeders/DemoAccountsSeeder.php`

```php
<?php

namespace Database\Seeders;

use App\Models\User;
use Database\Factories\InstructorProfileFactory;
use Database\Factories\UserFactory;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use LogicException;

class DemoAccountsSeeder extends Seeder
{
    public const PASSWORD = 'DemoAccess2026!';

    public function run(): void
    {
        if (! app()->environment('local', 'testing')) {
            throw new LogicException('Demo seeders require the local or testing environment.');
        }

        DB::transaction(function (): void {
            $admin = $this->account('admin', 'TRENEDU Demo Admin', UserFactory::new()->admin());
            $this->account('student', 'Rana Haddad', UserFactory::new());
            $this->account('student.second', 'Omar Saleh', UserFactory::new());
            $this->account('student.new', 'Lina Nasser', UserFactory::new());
            $this->account('student.unverified', 'Maya Ali', UserFactory::new()->unverified());
            $this->account('student.suspended', 'Samir Faris', UserFactory::new()->suspended());

            $instructor = $this->account('instructor', 'Yousef Karim', UserFactory::new()->instructor());
            $sandbox = $this->account('instructor.sandbox', 'Dina Mansour', UserFactory::new()->instructor());
            $pending = $this->account('instructor.pending', 'Noor Sami', UserFactory::new()->instructor());
            $rejected = $this->account('instructor.rejected', 'Nabil Amin', UserFactory::new()->instructor());

            foreach ([$instructor, $sandbox] as $approved) {
                $this->profile($approved, InstructorProfileFactory::new()->approved($admin));
            }
            $this->profile($pending, InstructorProfileFactory::new());
            $this->profile($rejected, InstructorProfileFactory::new()->rejected());
        });
    }

    private function account(string $alias, string $name, UserFactory $factory): User
    {
        $email = $alias.'@trenedu.test';

        return User::withTrashed()->where('email', $email)->first()
            ?? $factory->create(['email' => $email, 'name' => $name, 'password' => self::PASSWORD]);
    }

    private function profile(User $user, InstructorProfileFactory $factory): void
    {
        if (! $user->instructorProfile()->exists()) {
            $factory->for($user)->create();
        }
    }
}
```

### `server/database/seeders/DemoDataSeeder.php`

```php
<?php

namespace Database\Seeders;

use App\Models\User;
use Database\Factories\CategoryFactory;
use Database\Factories\CourseFactory;
use Database\Factories\EnrollmentFactory;
use Database\Factories\LessonFactory;
use Database\Factories\LessonProgressFactory;
use Database\Factories\OrderFactory;
use Database\Factories\ResourceFactory;
use Database\Factories\ReviewFactory;
use Database\Factories\ReviewReportFactory;
use Database\Factories\SubmissionFactory;
use Database\Factories\SubscriptionFactory;
use Database\Factories\TaskFactory;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use LogicException;

class DemoDataSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment('local', 'testing')) {
            throw new LogicException('Demo seeders require the local or testing environment.');
        }

        DB::transaction(function (): void {
            $this->call(DemoAccountsSeeder::class);

            $admin = $this->account('admin');
            $owner = $this->account('instructor');
            $sandbox = $this->account('instructor.sandbox');
            $pending = $this->account('instructor.pending');
            $student = $this->account('student');
            $second = $this->account('student.second');
            $new = $this->account('student.new');

            $courses = $this->catalog($owner, $sandbox);
            [$lessons, $tasks] = $this->content($courses);
            $enrollments = $this->commerce($courses, $student, $second, $new);
            $this->learning($enrollments, $lessons, $tasks, $student, $second);
            $this->reviews($courses, $student, $second, $owner, $admin);
            $this->subscriptions($owner, $pending);
        });
    }

    private function account(string $alias): User
    {
        return User::withTrashed()->where('email', $alias.'@trenedu.test')->firstOrFail();
    }

    private function catalog(User $owner, User $sandbox): array
    {
        $web = $this->fixture(CategoryFactory::new(), ['slug' => 'demo-web-development'], ['name' => 'Web Development']);
        $data = $this->fixture(CategoryFactory::new(), ['slug' => 'demo-databases'], ['name' => 'Databases']);
        $catalog = [
            'laravel' => [$owner, $web, 'Laravel API Foundations', 'published', '0.00', 'beginner', 'Build REST endpoints, validate requests, and test them.'],
            'react' => [$owner, $web, 'React and Sanctum Integration', 'published', '49.00', 'intermediate', 'Connect a React app to a Laravel API with cookie authentication.'],
            'mysql' => [$sandbox, $data, 'Practical MySQL for Laravel', 'published', '29.00', 'intermediate', 'Design queryable schemas and inspect execution plans.'],
            'draft' => [$owner, $web, 'Testing Laravel Policies', 'draft', '0.00', 'intermediate', 'Build authorization tests for a course platform.'],
            'review' => [$sandbox, $web, 'Production API Observability', 'pending_review', '0.00', 'advanced', 'Track request context, errors, and service health.'],
            'rejected' => [$owner, $data, 'Query Tuning Workshop', 'rejected', '19.00', 'advanced', 'Measure query performance using repeatable examples.'],
            'archived' => [$owner, $web, 'Legacy API Workshop', 'archived', '15.00', 'all_levels', 'Historical workshop for enrollment and order views.'],
        ];

        $courses = [];
        foreach ($catalog as $key => [$instructor, $category, $title, $status, $price, $level, $description]) {
            $courses[$key] = $this->fixture(
                CourseFactory::new()->for($instructor, 'instructor')->for($category),
                ['slug' => 'demo-'.str($title)->slug()],
                [
                    'title' => $title, 'description' => $description, 'status' => $status,
                    'price' => $price, 'level' => $level,
                    'published_at' => in_array($status, ['published', 'archived'], true) ? now()->subDays(20) : null,
                ]
            );
        }

        return $courses;
    }

    private function content(array $courses): array
    {
        $outline = [
            'laravel' => ['Build your first route', 'Validate and test a request'],
            'react' => ['Start a Sanctum session', 'Load the course dashboard'],
            'mysql' => ['Design a course schema', 'Find missing indexes'],
            'draft' => ['Write an ownership policy'],
            'review' => ['Track errors with request context'],
            'rejected' => ['Measure a slow query'],
            'archived' => ['Review a historical API'],
        ];

        $lessons = [];
        foreach ($outline as $key => $titles) {
            foreach ($titles as $index => $title) {
                $lessons[$key][] = $this->fixture(LessonFactory::new(), [
                    'course_id' => $courses[$key]->id, 'position' => $index + 1,
                ], [
                    'title' => $title,
                    'content' => "## $title\n\nFollow the example, then reproduce the result in an API test. Compare the response with the expected status and body.",
                ]);
            }

            $this->fixture(ResourceFactory::new(), [
                'lesson_id' => $lessons[$key][0]->id, 'title' => 'Demo lesson worksheet',
            ], ['file_url' => 'https://example.com/trenedu/'.$key.'/worksheet.pdf']);
        }

        $tasks = [
            'quiz' => $this->fixture(TaskFactory::new()->quiz(), [
                'lesson_id' => $lessons['laravel'][0]->id, 'title' => 'HTTP status quiz',
            ], ['due_at' => now()->subDay()]),
            'assignment' => $this->fixture(TaskFactory::new(), [
                'lesson_id' => $lessons['laravel'][1]->id, 'title' => 'Test a validation error',
            ], ['due_at' => now()->addDays(3), 'instructions' => 'Submit a request body that produces a 422 and explain the result.']),
            'mixed' => $this->fixture(TaskFactory::new()->quiz(true), [
                'lesson_id' => $lessons['react'][0]->id, 'title' => 'Sanctum integration quiz',
            ], ['due_at' => now()->addDays(5)]),
        ];

        return [$lessons, $tasks];
    }

    private function commerce(array $courses, User $student, User $second, User $new): array
    {
        $react = $this->fixture(OrderFactory::new()->completed(), ['stripe_session_id' => 'cs_demo_react_completed'], [
            'student_id' => $student->id, 'course_id' => $courses['react']->id, 'completed_at' => now()->subDays(6),
        ]);
        $legacy = $this->fixture(OrderFactory::new()->completed(), ['stripe_session_id' => 'cs_demo_legacy_completed'], [
            'student_id' => $second->id, 'course_id' => $courses['archived']->id, 'completed_at' => now()->subDays(18),
        ]);
        $refund = $this->fixture(OrderFactory::new()->refunded(), ['stripe_session_id' => 'cs_demo_mysql_refunded'], [
            'student_id' => $student->id, 'course_id' => $courses['mysql']->id,
            'completed_at' => now()->subDays(4), 'refunded_at' => now()->subDays(2),
        ]);
        foreach (['pending', 'failed', 'cancelled'] as $status) {
            $this->fixture(OrderFactory::new(), ['stripe_session_id' => 'cs_demo_mysql_'.$status], [
                'student_id' => $new->id, 'course_id' => $courses['mysql']->id, 'status' => $status,
            ]);
        }

        return [
            'free' => $this->fixture(EnrollmentFactory::new(), [
                'student_id' => $student->id, 'course_id' => $courses['laravel']->id,
            ]),
            'completed' => $this->fixture(EnrollmentFactory::new()->completed(), [
                'student_id' => $second->id, 'course_id' => $courses['laravel']->id,
            ]),
            'paid' => $this->fixture(EnrollmentFactory::new()->forOrder($react), [
                'student_id' => $student->id, 'course_id' => $courses['react']->id,
            ]),
            'legacy' => $this->fixture(EnrollmentFactory::new()->forOrder($legacy)->completed(), [
                'student_id' => $second->id, 'course_id' => $courses['archived']->id,
            ]),
            'revoked' => $this->fixture(EnrollmentFactory::new()->forOrder($refund)->revoked('refund'), [
                'student_id' => $student->id, 'course_id' => $courses['mysql']->id,
            ], ['revoked_at' => $refund->refunded_at]),
        ];
    }

    private function learning(array $enrollments, array $lessons, array $tasks, User $student, User $second): void
    {
        $this->fixture(LessonProgressFactory::new(), [
            'enrollment_id' => $enrollments['free']->id, 'lesson_id' => $lessons['laravel'][0]->id,
        ], ['completed_at' => now()->subDays(2)]);
        $this->fixture(LessonProgressFactory::new()->incomplete(), [
            'enrollment_id' => $enrollments['free']->id, 'lesson_id' => $lessons['laravel'][1]->id,
        ]);
        foreach ($lessons['laravel'] as $lesson) {
            $this->fixture(LessonProgressFactory::new(), [
                'enrollment_id' => $enrollments['completed']->id, 'lesson_id' => $lesson->id,
            ], ['completed_at' => $enrollments['completed']->completed_at]);
        }

        $this->fixture(SubmissionFactory::new()->graded(100), [
            'task_id' => $tasks['quiz']->id, 'student_id' => $student->id, 'attempt_number' => 1,
        ], ['submitted_at' => now()->subDays(2), 'graded_at' => now()->subDays(2)]);
        $this->fixture(SubmissionFactory::new(), [
            'task_id' => $tasks['assignment']->id, 'student_id' => $second->id, 'attempt_number' => 1,
        ], ['submitted_at' => now()->subHours(12)]);
    }

    private function reviews(array $courses, User $student, User $second, User $owner, User $admin): void
    {
        $visible = $this->fixture(ReviewFactory::new(), [
            'student_id' => $student->id, 'course_id' => $courses['laravel']->id,
        ], ['rating' => 4, 'comment' => 'The validation examples were useful.']);
        $hidden = $this->fixture(ReviewFactory::new()->hidden(), [
            'student_id' => $second->id, 'course_id' => $courses['laravel']->id,
        ], ['rating' => 3, 'comment' => 'Example review held for moderation.']);
        $this->fixture(ReviewReportFactory::new(), ['review_id' => $visible->id, 'reporter_id' => $second->id]);
        $this->fixture(ReviewReportFactory::new()->resolved($admin), [
            'review_id' => $hidden->id, 'reporter_id' => $owner->id,
        ]);
        $this->fixture(ReviewReportFactory::new()->dismissed($admin), [
            'review_id' => $visible->id, 'reporter_id' => $owner->id,
        ]);
    }

    private function subscriptions(User $owner, User $pending): void
    {
        $this->fixture(SubscriptionFactory::new()->premiumActive(), [
            'instructor_id' => $owner->id, 'plan' => 'premium_monthly',
        ]);
        $this->fixture(SubscriptionFactory::new(), [
            'instructor_id' => $pending->id, 'plan' => 'premium_yearly',
        ], ['status' => 'past_due', 'starts_at' => now()->subYear(), 'current_period_ends_at' => now()->subDay()]);
    }

    private function fixture(Factory $factory, array $identity, array $attributes = []): Model
    {
        $model = $factory->newModel();
        $query = $model->newQuery();

        if (in_array(SoftDeletes::class, class_uses_recursive($model), true)) {
            $query->withTrashed();
        }

        return $query->where($identity)->first() ?? $factory->create($identity + $attributes);
    }
}
```

### `server/tests/Feature/Database/DemoDataTest.php`

```php
<?php

namespace Tests\Feature\Database;

use App\Models\Category;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\InstructorProfile;
use App\Models\Lesson;
use App\Models\LessonProgress;
use App\Models\Order;
use App\Models\Resource;
use App\Models\Review;
use App\Models\ReviewReport;
use App\Models\Submission;
use App\Models\Subscription;
use App\Models\Task;
use App\Models\User;
use Database\Seeders\DemoAccountsSeeder;
use Database\Seeders\DemoDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;
use LogicException;
use Tests\TestCase;

class DemoDataTest extends TestCase
{
    use RefreshDatabase;
    private const TABLES = [
        'users', 'instructor_profiles', 'categories', 'courses', 'lessons', 'resources', 'tasks',
        'orders', 'enrollments', 'lesson_progress', 'submissions', 'reviews', 'review_reports', 'subscriptions',
    ];

    public function test_demo_data_is_repeatable_and_usable_through_the_apis(): void
    {
        Http::preventStrayRequests();
        Notification::fake();

        $this->seed();
        $counts = $this->counts();
        foreach ($counts as $table => $count) {
            $this->assertGreaterThan(0, $count, "No fixture rows in $table.");
        }

        $admin = User::query()->where('email', 'admin@trenedu.test')->sole();
        $demoInstructor = User::query()->where('email', 'instructor@trenedu.test')->sole();
        $demoInstructor->instructorProfile->update(['headline' => 'Edited after first seed']);
        $this->seed();
        $this->assertSame($counts, $this->counts());
        $this->assertSame('Edited after first seed', $demoInstructor->instructorProfile()->sole()->headline);
        $this->assertSame($admin->id, $demoInstructor->instructorProfile()->sole()->approved_by);
        $this->assertDatabaseCount('personal_access_tokens', 0);
        $this->assertDatabaseCount('password_reset_tokens', 0);
        $this->assertDatabaseCount('jobs', 0);

        Notification::assertNothingSent();
        $this->assertTrue(Hash::check(DemoAccountsSeeder::PASSWORD, $admin->password));
        $this->getJson('/api/courses')->assertOk()->assertJsonCount(3, 'data');

        $student = User::query()->where('email', 'student@trenedu.test')->sole();
        $this->postJson('/login', ['email' => $student->email, 'password' => DemoAccountsSeeder::PASSWORD])
            ->assertOk()->assertJsonPath('data.id', $student->id);
        $course = Course::query()->where('slug', 'demo-laravel-api-foundations')->sole();
        $lesson = $course->lessons()->where('position', 1)->sole();
        $this->signInAs($student)->getJson('/api/student/dashboard')->assertOk()
            ->assertJsonPath('meta.enrolled_courses_total', 2)
            ->assertJsonPath('meta.upcoming_tasks_total', 2);
        $this->getJson("/api/student/courses/{$course->id}/lessons/{$lesson->id}/resources")
            ->assertOk()->assertJsonPath('data.0.title', 'Demo lesson worksheet');
        $this->signInAs($demoInstructor)->getJson('/api/instructor/dashboard')->assertOk()
            ->assertJsonPath('data.totals.pending_submissions', 1)
            ->assertJsonPath('data.earnings.0.instructor_earnings', '51.20');
        $this->getJson('/api/instructor/subscriptions')->assertOk()->assertJsonPath('data.0.is_premium', true);
        $this->signInAs($admin)->getJson('/api/admin/dashboard')->assertOk()
            ->assertJsonPath('data.totals.orders.total', 6)
            ->assertJsonPath('data.platform_revenue.0.platform_fees', '12.80');
    }

    public function test_factories_create_models_and_keep_related_fixtures_consistent(): void
    {
        foreach ([User::class, InstructorProfile::class, Category::class, Course::class, Lesson::class, Resource::class,
            Task::class, Order::class, Enrollment::class, LessonProgress::class, Submission::class, Review::class,
            ReviewReport::class, Subscription::class] as $model) {
            $this->assertTrue($model::factory()->create()->exists);
        }

        $order = Order::factory()->completed()->create(['amount' => '24.99']);
        $paid = Enrollment::factory()->forOrder($order)->create();
        $this->assertSame($order->student_id, $paid->student_id);
        $this->assertSame($order->course_id, $paid->course_id);
        $this->assertSame('5.00', $order->platform_fee);
        $this->assertSame('19.99', $order->instructor_earning);

        $progress = LessonProgress::factory()->incomplete()->create();
        $this->assertSame($progress->enrollment->course_id, $progress->lesson->course_id);
        $this->assertNull($progress->completed_at);

        $task = Task::factory()->quiz(true)->create();
        $attempt = Submission::factory()->for($task)->create();
        $this->assertSame('b', $attempt->answers['q1']);
        $this->assertNotEmpty($attempt->answers['q2']);
        $this->assertDatabaseHas('enrollments', [
            'course_id' => $task->lesson->course_id,
            'student_id' => $attempt->student_id,
        ]);
    }

    public function test_demo_data_refuses_non_local_and_non_testing_environments(): void
    {
        $this->app['env'] = 'production';

        try {
            (new DemoDataSeeder())->run();
            $this->fail('Demo seeding unexpectedly ran in production.');
        } catch (LogicException $exception) {
            $this->assertSame('Demo seeders require the local or testing environment.', $exception->getMessage());
            $this->assertDatabaseCount('users', 0);
        } finally {
            $this->app['env'] = 'testing';
        }
    }

    private function counts(): array
    {
        $counts = [];
        foreach (self::TABLES as $table) {
            $counts[$table] = DB::table($table)->count();
        }

        return $counts;
    }

    private function signInAs(User $user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->actingAs($user, 'web');
    }
}
```
