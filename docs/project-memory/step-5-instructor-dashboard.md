# Instructor dashboard API

The later [admin dashboard](step-5-admin-dashboard.md) guide includes the shared revenue query and shared course summary resource used by both dashboards.

The dashboard provides course and enrollment summaries, a grading queue, and recorded course earnings in one response. The signed-in instructor determines the course scope for every section.

## Artisan commands

Run from `server` with the PHP executable used by this checkout. The scaffold files already exist. The dashboard uses the existing courses, enrollments, submissions, and orders tables.

```powershell
rtk proxy php artisan make:request Dashboard/ShowInstructorDashboardRequest
rtk proxy php artisan make:controller Dashboard/InstructorDashboardController
rtk proxy php artisan make:resource Dashboard/InstructorDashboardResource
rtk proxy php artisan make:resource Dashboard/InstructorDashboardCourseResource
rtk proxy php artisan make:resource Dashboard/InstructorDashboardEnrollmentResource
rtk proxy php artisan make:resource Dashboard/PendingDashboardSubmissionResource
rtk proxy php artisan make:resource Dashboard/DashboardEarningsResource
rtk proxy php artisan make:test Dashboard/InstructorDashboardTest
rtk proxy php artisan route:list --name=instructor.dashboard
rtk proxy php artisan test --filter=InstructorDashboardTest
```

## Files

| File under `server` | Purpose |
| --- | --- |
| `app/Http/Requests/Dashboard/ShowInstructorDashboardRequest.php` | Authorizes approved instructors and validates preview limits and UTC date filters. |
| `app/Http/Controllers/Dashboard/InstructorDashboardController.php` | Builds owned-course totals, previews, the grading queue, and currency groups. |
| `app/Http/Resources/Dashboard/InstructorDashboardResource.php` | Groups dashboard data for React. |
| `app/Http/Resources/Dashboard/InstructorDashboardCourseResource.php` | Formats course summaries and enrollment counts. |
| `app/Http/Resources/Dashboard/InstructorDashboardEnrollmentResource.php` | Formats recent enrollment records. |
| `app/Http/Resources/Dashboard/PendingDashboardSubmissionResource.php` | Returns queue details and IDs for opening an attempt. |
| `app/Http/Resources/Dashboard/DashboardEarningsResource.php` | Formats order counts and recorded amounts by currency. |
| `routes/api/instructor.php` | Registers the authenticated dashboard route with private, no-store responses. |
| `tests/Feature/Dashboard/InstructorDashboardTest.php` | Verifies access, owner isolation, preview limits, grading, and earnings. |

## Dashboard rules

- Active instructors with an approved profile can use the endpoint. The instructor ID comes from the session. A caller-supplied `instructor_id` returns a validation error.
- Courses and enrollment counts include all statuses for owned courses that still exist, including archived courses. Courses sort by most recently updated, then ID descending. Recent enrollments sort by enrollment date and ID descending. Totals count eligible rows before preview limits.
- The grading queue includes attempts with status `submitted` under a live task, lesson, and owned course. It lists the oldest submissions first, then orders ties by ID ascending. The queue has the IDs for the existing submission detail and grading routes. Learner answers and file URLs stay in the submission detail endpoint.
- Earnings count positive completed orders with a completion timestamp and no recorded full refund. Archived and soft-deleted courses keep their earnings history. The course owner determines attribution. Amounts are summed separately by currency and returned as decimal strings. The instructor share is the amount recorded after platform commission. Payouts, processing fees, and partial refund adjustments are outside these recorded totals.
- Earnings use order completion dates. Both date bounds are optional, inclusive UTC calendar dates, and affect only the earnings section. Omitting them returns all recorded earnings.

## Route and query parameters

`GET /api/instructor/dashboard` returns `200` with `data.totals`, `data.courses`, `data.recent_enrollments`, `data.pending_submissions`, and `data.earnings`. The `meta` object includes the applied preview limits and earnings date filters.

| Parameter | Accepted value | Default |
| --- | --- | --- |
| `course_limit` | Integer from 1 to 50 | 10 |
| `enrollment_limit` | Integer from 1 to 50 | 10 |
| `submission_limit` | Integer from 1 to 50 | 10 |
| `earnings_from` | UTC date in `YYYY-MM-DD` format | No lower date bound |
| `earnings_to` | UTC date in `YYYY-MM-DD` format, on or after `earnings_from` when both are set | No upper date bound |

## API examples

Use `http://localhost:8000` and sign in as an active approved instructor. Call `GET /sanctum/csrf-cookie` and `POST /login` and keep the session cookies. For the dashboard GET send `Accept: application/json` and `Origin: http://localhost:5173`. The GET request has no body. [Authentication guide](step-4-authentication.md)

### Load the dashboard

`GET /api/instructor/dashboard?course_limit=5&enrollment_limit=5&submission_limit=5&earnings_from=2026-12-01&earnings_to=2026-12-31`

Expect `200` and a private, no-store response. The following example includes one USD order and one pending assignment.

```json
{
  "data": {
    "totals": {
      "courses": {"total": 1, "draft": 0, "pending_review": 0, "published": 1, "rejected": 0, "archived": 0},
      "enrollments": {"total": 1, "active": 1, "completed": 0, "revoked": 0},
      "pending_submissions": 1
    },
    "courses": [
      {"id": 1, "title": "Laravel Basics", "slug": "laravel-basics", "status": "published", "enrollments_count": 1, "updated_at": "2026-12-17T12:00:00.000000Z"}
    ],
    "recent_enrollments": [
      {"id": 8, "student_id": 5, "course_id": 1, "course_title": "Laravel Basics", "status": "active", "enrolled_at": "2026-12-17T12:01:00.000000Z"}
    ],
    "pending_submissions": [
      {"id": 7, "student_id": 5, "attempt_number": 1, "submitted_at": "2026-12-17T12:30:00.000000Z", "course_id": 1, "course_title": "Laravel Basics", "lesson_id": 2, "lesson_title": "Routing", "task_id": 4, "task_title": "Routing exercise", "task_type": "assignment"}
    ],
    "earnings": [
      {"currency": "USD", "paid_orders": 1, "gross_sales": "24.99", "platform_fees": "5.00", "instructor_earnings": "19.99"}
    ]
  },
  "meta": {
    "course_limit": 5,
    "enrollment_limit": 5,
    "submission_limit": 5,
    "earnings_from": "2026-12-01",
    "earnings_to": "2026-12-31",
    "earnings_timezone": "UTC"
  }
}
```

### Verify queue, earnings, and errors

- Grade the example attempt using the [instructor submission API](step-5-submissions.md). Refresh the dashboard and check that the attempt has left the pending queue and its total has decreased.
- Set the earnings dates to a period with no eligible orders. Expect an empty earnings array. The course, enrollment, and queue totals still cover all owned courses.
- Use a different active approved instructor account. Expect only that account's courses and related records. An instructor without courses receives zero totals and empty previews.
- Without a session, the endpoint returns `401`. A student, admin, suspended instructor, or instructor with a pending or rejected profile receives `403`.
- A request such as `GET /api/instructor/dashboard?course_limit=0&earnings_from=2026-12-31&earnings_to=2026-12-01` returns `422` with field errors.

## Full code

These snapshots contain the implementation, route wiring, and tests.

### `server/app/Http/Requests/Dashboard/ShowInstructorDashboardRequest.php`

```php
<?php

namespace App\Http\Requests\Dashboard;

use App\Models\Course;
use Illuminate\Foundation\Http\FormRequest;

class ShowInstructorDashboardRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('teach', Course::class);
    }

    public function rules(): array
    {
        $toRules = ['sometimes', 'required', 'date_format:Y-m-d'];
        if ($this->filled('earnings_from')) {
            $toRules[] = 'after_or_equal:earnings_from';
        }

        return [
            'course_limit' => ['sometimes', 'integer', 'between:1,50'],
            'enrollment_limit' => ['sometimes', 'integer', 'between:1,50'],
            'submission_limit' => ['sometimes', 'integer', 'between:1,50'],
            'earnings_from' => ['sometimes', 'required', 'date_format:Y-m-d'],
            'earnings_to' => $toRules,
            'instructor_id' => ['missing'],
        ];
    }
}
```

### `server/app/Http/Controllers/Dashboard/InstructorDashboardController.php`

```php
<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Http\Requests\Dashboard\ShowInstructorDashboardRequest;
use App\Http\Resources\Dashboard\InstructorDashboardResource;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Order;
use App\Models\Submission;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

class InstructorDashboardController extends Controller
{
    public function show(ShowInstructorDashboardRequest $request): InstructorDashboardResource
    {
        $instructorId = $request->user()->id;
        $courseLimit = $request->integer('course_limit', 10);
        $enrollmentLimit = $request->integer('enrollment_limit', 10);
        $submissionLimit = $request->integer('submission_limit', 10);
        $from = $request->validated('earnings_from');
        $to = $request->validated('earnings_to');

        $courses = Course::query()->where('instructor_id', $instructorId);
        $courseIds = (clone $courses)->select('courses.id');
        $enrollments = Enrollment::query()->whereIn('course_id', $courseIds);
        $pending = Submission::query()->where('status', 'submitted')
            ->whereHas('task', fn (Builder $task) => $task->withoutTrashed()
                ->whereHas('lesson', fn (Builder $lesson) => $lesson->withoutTrashed()
                    ->whereIn('course_id', $courseIds)));

        $courseCounts = $this->statusCounts(clone $courses, ['draft', 'pending_review', 'published', 'rejected', 'archived']);
        $enrollmentCounts = $this->statusCounts(clone $enrollments, ['active', 'completed', 'revoked']);

        return (new InstructorDashboardResource([
            'totals' => [
                'courses' => ['total' => array_sum($courseCounts), ...$courseCounts],
                'enrollments' => ['total' => array_sum($enrollmentCounts), ...$enrollmentCounts],
                'pending_submissions' => (clone $pending)->count(),
            ],
            'courses' => $courses->withCount('enrollments')->orderByDesc('updated_at')
                ->orderByDesc('id')->limit($courseLimit)->get(),
            'enrollments' => $enrollments->with('course:id,title')->orderByDesc('enrolled_at')
                ->orderByDesc('id')->limit($enrollmentLimit)->get(),
            'submissions' => $pending->with(['task:id,lesson_id,title,type', 'task.lesson:id,course_id,title', 'task.lesson.course:id,title'])
                ->orderBy('submitted_at')->orderBy('id')->limit($submissionLimit)
                ->get(['id', 'task_id', 'student_id', 'attempt_number', 'submitted_at']),
            'earnings' => $this->earnings($instructorId, $from, $to),
        ]))->additional([
            'meta' => [
                'course_limit' => $courseLimit,
                'enrollment_limit' => $enrollmentLimit,
                'submission_limit' => $submissionLimit,
                'earnings_from' => $from,
                'earnings_to' => $to,
                'earnings_timezone' => 'UTC',
            ],
        ]);
    }

    private function statusCounts(Builder $query, array $statuses): array
    {
        $counts = $query->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status');
        $result = [];

        foreach ($statuses as $status) {
            $result[$status] = (int) ($counts[$status] ?? 0);
        }

        return $result;
    }

    private function earnings(int $instructorId, ?string $from, ?string $to): Collection
    {
        $orders = Order::query()
            ->whereHas('course', fn (Builder $course) => $course->withTrashed()->where('instructor_id', $instructorId))
            ->where('status', 'completed')->where('amount', '>', 0)
            ->whereNotNull('completed_at')->whereNull('refunded_at');

        if ($from !== null) {
            $orders->where('completed_at', '>=', CarbonImmutable::createFromFormat('!Y-m-d', $from, 'UTC'));
        }
        if ($to !== null) {
            $orders->where('completed_at', '<', CarbonImmutable::createFromFormat('!Y-m-d', $to, 'UTC')->addDay());
        }

        return $orders->selectRaw(
            'currency, count(*) as paid_orders, sum(amount) as gross_sales, '
            .'sum(platform_fee) as platform_fees, sum(instructor_earning) as instructor_earnings'
        )->groupBy('currency')->orderBy('currency')->withCasts([
            'gross_sales' => 'decimal:2',
            'platform_fees' => 'decimal:2',
            'instructor_earnings' => 'decimal:2',
        ])->get();
    }
}
```

### `server/app/Http/Resources/Dashboard/InstructorDashboardResource.php`

```php
<?php

namespace App\Http\Resources\Dashboard;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class InstructorDashboardResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'totals' => $this->resource['totals'],
            'courses' => InstructorDashboardCourseResource::collection($this->resource['courses']),
            'recent_enrollments' => InstructorDashboardEnrollmentResource::collection($this->resource['enrollments']),
            'pending_submissions' => PendingDashboardSubmissionResource::collection($this->resource['submissions']),
            'earnings' => DashboardEarningsResource::collection($this->resource['earnings']),
        ];
    }
}
```

### `server/app/Http/Resources/Dashboard/InstructorDashboardCourseResource.php`

```php
<?php

namespace App\Http\Resources\Dashboard;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class InstructorDashboardCourseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'slug' => $this->slug,
            'status' => $this->status,
            'enrollments_count' => (int) $this->enrollments_count,
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
```

### `server/app/Http/Resources/Dashboard/InstructorDashboardEnrollmentResource.php`

```php
<?php

namespace App\Http\Resources\Dashboard;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class InstructorDashboardEnrollmentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'student_id' => $this->student_id,
            'course_id' => $this->course_id,
            'course_title' => $this->course->title,
            'status' => $this->status,
            'enrolled_at' => $this->enrolled_at?->toISOString(),
        ];
    }
}
```

### `server/app/Http/Resources/Dashboard/PendingDashboardSubmissionResource.php`

```php
<?php

namespace App\Http\Resources\Dashboard;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PendingDashboardSubmissionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $lesson = $this->task->lesson;

        return [
            'id' => $this->id,
            'student_id' => $this->student_id,
            'attempt_number' => $this->attempt_number,
            'submitted_at' => $this->submitted_at?->toISOString(),
            'course_id' => $lesson->course_id,
            'course_title' => $lesson->course->title,
            'lesson_id' => $lesson->id,
            'lesson_title' => $lesson->title,
            'task_id' => $this->task_id,
            'task_title' => $this->task->title,
            'task_type' => $this->task->type,
        ];
    }
}
```

### `server/app/Http/Resources/Dashboard/DashboardEarningsResource.php`

```php
<?php

namespace App\Http\Resources\Dashboard;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DashboardEarningsResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'currency' => $this->currency,
            'paid_orders' => (int) $this->paid_orders,
            'gross_sales' => $this->gross_sales,
            'platform_fees' => $this->platform_fees,
            'instructor_earnings' => $this->instructor_earnings,
        ];
    }
}
```

### `server/routes/api/instructor.php`

```php
<?php

use App\Http\Controllers\Course\CourseController;
use App\Http\Controllers\Lesson\LessonController;
use App\Http\Controllers\Lesson\ResourceController;
use App\Http\Controllers\Lesson\TaskController;
use App\Models\Course;
use App\Http\Controllers\Submission\SubmissionController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Enrollment\EnrollmentController;
use App\Http\Controllers\Progress\LessonProgressController;
use App\Http\Controllers\Order\OrderController;
use App\Http\Controllers\Review\ManageReviewController;
use App\Http\Controllers\Review\ReviewReportController;
use App\Http\Controllers\Subscription\SubscriptionController;
use App\Http\Controllers\Instructor\InstructorProfileController;
use App\Http\Controllers\Dashboard\InstructorDashboardController;

Route::prefix('instructor')->name('instructor.')->group(function () {
    Route::get('dashboard', [InstructorDashboardController::class, 'show'])
        ->middleware('cache.headers:private;no_store')->name('dashboard.show');
    Route::get('profile', [InstructorProfileController::class, 'show'])->name('profile.show');
    Route::patch('profile', [InstructorProfileController::class, 'update'])->name('profile.update');
    Route::post('profile/submit', [InstructorProfileController::class, 'submit'])->name('profile.submit');
    Route::get('subscription-plans', [SubscriptionController::class, 'plans'])->name('subscription-plans.index');
    Route::post('subscriptions/checkout', [SubscriptionController::class, 'checkout'])->name('subscriptions.checkout');
    Route::post('subscriptions/portal', [SubscriptionController::class, 'portal'])->name('subscriptions.portal');
    Route::get('subscriptions', [SubscriptionController::class, 'mine'])->name('subscriptions.index');
    Route::get('subscriptions/{subscription}', [SubscriptionController::class, 'showMine'])->name('subscriptions.show');
});

Route::prefix('instructor')->name('instructor.')->can('teach', Course::class)->group(function () {
    Route::get('courses/{course}/orders', [OrderController::class, 'forCourse'])->name('courses.orders.index');
    Route::get('courses/{course}/orders/{order}', [OrderController::class, 'showForCourse'])
        ->scopeBindings()->name('courses.orders.show');
    Route::apiResource('courses.reviews.reports', ReviewReportController::class)->only('store')->scoped();
    Route::apiResource('courses.reviews', ManageReviewController::class)->only('index');
    Route::get('courses/{course}/enrollments/{enrollment}/progress', [LessonProgressController::class, 'index'])
        ->scopeBindings()->name('courses.enrollments.progress.index');
    Route::apiResource('courses.enrollments', EnrollmentController::class)->only(['index', 'show'])->scoped();
    Route::apiResource('courses', CourseController::class);
    Route::apiResource('courses.lessons', LessonController::class)->scoped();
    Route::apiResource('courses.lessons.resources', ResourceController::class)->scoped();
    Route::apiResource('courses.lessons.tasks', TaskController::class)->scoped();
    Route::apiResource('courses.lessons.tasks.submissions', SubmissionController::class)
        ->only(['index', 'show', 'update'])->scoped();
});
```

### `server/tests/Feature/Dashboard/InstructorDashboardTest.php`

```php
<?php

namespace Tests\Feature\Dashboard;

use App\Models\Category;
use App\Models\Course;
use App\Models\Submission;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InstructorDashboardTest extends TestCase
{
    use RefreshDatabase;

    private const URL = '/api/instructor/dashboard';

    public function test_dashboard_requires_an_active_approved_instructor_and_valid_input(): void
    {
        $this->getJson(self::URL)->assertUnauthorized();
        $unapproved = User::factory()->create(['role' => 'instructor']);
        $unapproved->instructorProfile()->create(['approval_status' => 'pending']);
        $suspended = $this->instructor(['status' => 'suspended']);

        foreach ([$unapproved, $suspended, User::factory()->create(), User::factory()->create(['role' => 'admin'])] as $blocked) {
            $this->signInAs($blocked)->getJson(self::URL)->assertForbidden();
        }

        $this->signInAs($this->instructor())
            ->getJson(self::URL.'?course_limit=0&enrollment_limit=51&submission_limit=bad&earnings_from=2026-12-17&earnings_to=2026-12-16&instructor_id=1')
            ->assertUnprocessable()->assertJsonValidationErrors([
                'course_limit', 'enrollment_limit', 'submission_limit', 'earnings_to', 'instructor_id',
            ]);
        $this->getJson(self::URL.'?earnings_from=2026-02-30')->assertUnprocessable()
            ->assertJsonValidationErrors('earnings_from');

        $empty = $this->getJson(self::URL)->assertOk()
            ->assertJsonPath('data.totals.courses.total', 0)
            ->assertJsonPath('data.totals.enrollments.total', 0)
            ->assertJsonPath('data.totals.pending_submissions', 0)
            ->assertJsonCount(0, 'data.courses')->assertJsonCount(0, 'data.recent_enrollments')
            ->assertJsonCount(0, 'data.pending_submissions')->assertJsonCount(0, 'data.earnings');
        $this->assertStringContainsString('no-store', $empty->headers->get('Cache-Control'));
    }

    public function test_previews_are_scoped_to_owned_courses_and_totals_ignore_preview_limits(): void
    {
        $owner = $this->instructor();
        $other = $this->instructor();
        $category = Category::create(['name' => 'Development', 'slug' => 'development']);
        $student = User::factory()->create();
        $secondStudent = User::factory()->create();
        $published = $this->course($category, $owner, 'published', 'published');
        $draft = $this->course($category, $owner, 'draft', 'draft');
        $archived = $this->course($category, $owner, 'archived', 'archived');
        $deleted = $this->course($category, $owner, 'deleted');
        $foreign = $this->course($category, $other, 'foreign');
        $published->updated_at = now()->addSecond();
        $published->save(['timestamps' => false]);

        $recent = $published->enrollments()->create(['student_id' => $student->id, 'enrolled_at' => now()]);
        $published->enrollments()->create(['student_id' => $secondStudent->id, 'status' => 'completed', 'enrolled_at' => now()->subDay()]);
        $archived->enrollments()->create(['student_id' => $student->id, 'status' => 'revoked', 'enrolled_at' => now()->subDay()]);
        $deleted->enrollments()->create(['student_id' => $student->id]);
        $foreign->enrollments()->create(['student_id' => $student->id]);

        $pending = $this->submission($this->task($archived), $student, ['submitted_at' => now()->subHours(2)]);
        $this->submission($this->task($published), $student, ['submitted_at' => now()->subHour()]);
        $this->submission($this->task($published), $student, ['status' => 'graded', 'grade' => 100]);
        $this->submission($this->task($foreign), $student, ['submitted_at' => now()->subDays(5)]);
        $this->submission($this->task($deleted), $student);
        $deleted->delete();
        $deletedLessonTask = $this->task($draft);
        $this->submission($deletedLessonTask, $student);
        $deletedLessonTask->lesson->delete();
        $deletedTask = $this->task($draft);
        $this->submission($deletedTask, $student);
        $deletedTask->delete();

        $this->signInAs($owner)->getJson(self::URL.'?course_limit=1&enrollment_limit=1&submission_limit=1')
            ->assertOk()->assertJsonPath('data.totals.courses.total', 3)
            ->assertJsonPath('data.totals.courses.archived', 1)
            ->assertJsonPath('data.totals.enrollments.total', 3)
            ->assertJsonPath('data.totals.enrollments.revoked', 1)
            ->assertJsonPath('data.totals.pending_submissions', 2)
            ->assertJsonCount(1, 'data.courses')->assertJsonPath('data.courses.0.id', $published->id)
            ->assertJsonPath('data.courses.0.enrollments_count', 2)
            ->assertJsonCount(1, 'data.recent_enrollments')->assertJsonPath('data.recent_enrollments.0.id', $recent->id)
            ->assertJsonMissingPath('data.recent_enrollments.0.order_id')
            ->assertJsonCount(1, 'data.pending_submissions')->assertJsonPath('data.pending_submissions.0.id', $pending->id)
            ->assertJsonPath('data.pending_submissions.0.course_id', $archived->id)
            ->assertJsonMissingPath('data.pending_submissions.0.answers')
            ->assertJsonMissingPath('data.pending_submissions.0.file_url');
    }

    public function test_earnings_use_completed_unrefunded_orders_by_currency_and_inclusive_utc_dates(): void
    {
        $owner = $this->instructor();
        $other = $this->instructor();
        $category = Category::create(['name' => 'Development', 'slug' => 'development']);
        $course = $this->course($category, $owner, 'live', 'published');
        $deleted = $this->course($category, $owner, 'deleted');
        $foreign = $this->course($category, $other, 'foreign');
        $student = User::factory()->create();
        $body = ['completed_at' => '2026-12-17 12:00:00'];

        $this->order($course, $student, ['completed_at' => '2026-12-17 00:00:00']);
        $this->order($deleted, $student, ['completed_at' => '2026-12-17 23:59:59']);
        $deleted->delete();
        $this->order($course, $student, ['currency' => 'EUR', 'amount' => '10.01', 'platform_fee' => '2.00', 'instructor_earning' => '8.01'] + $body);
        $this->order($course, $student, ['completed_at' => '2026-12-18 00:00:00']);
        $this->order($course, $student, ['status' => 'refunded', 'refunded_at' => '2026-12-18 00:00:00'] + $body);
        $this->order($course, $student, ['status' => 'pending'] + $body);
        $this->order($course, $student, ['completed_at' => null]);
        $this->order($course, $student, ['refunded_at' => '2026-12-18 00:00:00'] + $body);
        $this->order($foreign, $student, $body);

        $this->signInAs($owner)->getJson(self::URL.'?earnings_from=2026-12-17&earnings_to=2026-12-17')->assertOk()
            ->assertJsonPath('meta.earnings_timezone', 'UTC')
            ->assertJsonCount(2, 'data.earnings')
            ->assertJsonPath('data.earnings.0.currency', 'EUR')
            ->assertJsonPath('data.earnings.0.instructor_earnings', '8.01')
            ->assertJsonPath('data.earnings.1.currency', 'USD')
            ->assertJsonPath('data.earnings.1.paid_orders', 2)
            ->assertJsonPath('data.earnings.1.gross_sales', '49.98')
            ->assertJsonPath('data.earnings.1.platform_fees', '10.00')
            ->assertJsonPath('data.earnings.1.instructor_earnings', '39.98');

        $this->getJson(self::URL)->assertOk()->assertJsonPath('data.earnings.1.paid_orders', 3)
            ->assertJsonPath('data.earnings.1.instructor_earnings', '59.97');
    }

    private function instructor(array $attributes = []): User
    {
        $user = User::factory()->create($attributes + ['role' => 'instructor']);
        $user->instructorProfile()->create(['approval_status' => 'approved']);

        return $user;
    }

    private function course(Category $category, User $owner, string $slug, string $status = 'published'): Course
    {
        return $owner->courses()->create([
            'title' => $slug, 'slug' => $slug, 'category_id' => $category->id,
            'status' => $status, 'description' => 'Course description',
        ]);
    }

    private function task(Course $course): Task
    {
        $lesson = $course->lessons()->create(['title' => 'Lesson', 'position' => $course->lessons()->withTrashed()->count() + 1]);

        return $lesson->tasks()->create(['title' => 'Take-home task', 'type' => 'assignment']);
    }

    private function submission(Task $task, User $student, array $attributes = []): Submission
    {
        return $task->submissions()->create($attributes + [
            'student_id' => $student->id, 'submitted_at' => now(), 'answers' => ['text' => 'private work'],
            'file_url' => 'https://example.com/work.pdf',
        ]);
    }

    private function order(Course $course, User $student, array $attributes): void
    {
        $course->orders()->create($attributes + [
            'student_id' => $student->id, 'currency' => 'USD', 'status' => 'completed',
            'amount' => '24.99', 'platform_fee' => '5.00', 'instructor_earning' => '19.99',
        ]);
    }

    private function signInAs(User $user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->actingAs($user, 'web');
    }
}
```
