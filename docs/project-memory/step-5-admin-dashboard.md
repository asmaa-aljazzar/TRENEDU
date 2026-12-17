# Admin dashboard API

The dashboard combines counts, recent records, and recorded platform revenue in one private response for active admins.

## Artisan commands

Run from `server` with the PHP executable configured for the checkout. The scaffold files already exist. The dashboard uses the existing user, course, enrollment, and order tables.

```powershell
rtk proxy php artisan make:request Dashboard/ShowAdminDashboardRequest
rtk proxy php artisan make:controller Dashboard/AdminDashboardController
rtk proxy php artisan make:resource Dashboard/AdminDashboardResource
rtk proxy php artisan make:resource Dashboard/AdminDashboardOrderResource
rtk proxy php artisan make:test Dashboard/AdminDashboardTest
rtk proxy php artisan route:list --name=admin.dashboard
rtk proxy php artisan test --filter=AdminDashboardTest
```

## Files

| File under `server` | Purpose |
| --- | --- |
| `app/Http/Requests/Dashboard/ShowAdminDashboardRequest.php` | Checks active-admin authorization and validates preview limits and revenue dates. |
| `app/Http/Controllers/Dashboard/AdminDashboardController.php` | Queries platform totals and recent records and calls the revenue service. |
| `app/Http/Resources/Dashboard/AdminDashboardResource.php` | Groups the dashboard sections. |
| `app/Http/Resources/Dashboard/AdminDashboardOrderResource.php` | Formats recent orders with course context. |
| `app/Http/Resources/Dashboard/DashboardCourseSummaryResource.php`, `DashboardEarningsResource.php` | Format course and currency summaries for both dashboards. |
| `app/Http/Resources/Admin/ManagedUserResource.php`, `app/Http/Resources/Enrollment/EnrollmentResource.php` | Supply the existing admin user and enrollment response shapes. |
| `app/Services/Dashboard/CourseOrderRevenue.php` | Shares completion, refund, currency, and date rules with the instructor dashboard. |
| `app/Http/Controllers/Dashboard/InstructorDashboardController.php`, `app/Http/Resources/Dashboard/InstructorDashboardResource.php` | Use the shared query and course resource while keeping the instructor response shape. |
| `routes/api/admin.php` | Registers the authenticated admin route with private, no-store responses. |
| `tests/Feature/Dashboard/AdminDashboardTest.php` | Tests admin permissions, record history, preview limits, and revenue. |

## Dashboard rules

- Totals cover all matching records before preview limits. Users are grouped by role and account status. Courses, enrollments, and orders are grouped by their own statuses. Every supported status appears, including those with zero records.
- User and course totals exclude soft-deleted records. Enrollment and order totals retain history for deleted users and courses. When a recent enrollment or order refers to a deleted course, its response includes a deletion flag.
- Recent users and orders sort by creation time descending. Courses sort by last update and enrollments sort by enrollment time, both descending. Ties sort by ID descending.
- Recorded platform revenue is the sum of `platform_fee` on positive completed course orders with a completion timestamp and no recorded full refund. Each currency has its own row with the paid order count, gross sales, platform fees, and instructor share. Amounts are decimal strings.
- Revenue dates apply only to the revenue section and use the order completion timestamp. Each bound is an inclusive UTC calendar date. Omitting both returns all recorded course-order revenue.
- The total covers the local course order ledger. Premium subscription receipts, payout balances, processor charges, and partial refund adjustments fall outside that ledger total.

## Route and query parameters

`GET /api/admin/dashboard` returns `200` with totals, recent users, recent courses, recent enrollments, recent orders, and platform revenue. The `meta` object returns the applied limits and revenue filters.

| Parameter | Accepted value | Default |
| --- | --- | --- |
| `user_limit` | Integer from 1 to 50 | 10 |
| `course_limit` | Integer from 1 to 50 | 10 |
| `enrollment_limit` | Integer from 1 to 50 | 10 |
| `order_limit` | Integer from 1 to 50 | 10 |
| `revenue_from` | UTC date in `YYYY-MM-DD` format | No lower bound |
| `revenue_to` | UTC date in `YYYY-MM-DD` format, on or after `revenue_from` if both are set | No upper bound |

## API examples

Use `http://localhost:8000`. First call `GET /sanctum/csrf-cookie` and `POST /login` as an active admin, then keep the session cookies. Send `Accept: application/json` and `Origin: http://localhost:5173`. The dashboard GET has no body. [Authentication guide](step-4-authentication.md)

### Load the dashboard

`GET /api/admin/dashboard?user_limit=1&course_limit=1&enrollment_limit=1&order_limit=1&revenue_from=2026-12-01&revenue_to=2026-12-31`

Expect `200` and `Cache-Control: no-store, private`. This example shows one completed USD order within the filter.

```json
{
  "data": {
    "totals": {
      "users": {"total": 3, "by_role": {"student": 1, "instructor": 1, "admin": 1}, "by_status": {"active": 3, "suspended": 0}},
      "courses": {"total": 1, "by_status": {"draft": 0, "pending_review": 0, "published": 1, "rejected": 0, "archived": 0}},
      "enrollments": {"total": 1, "by_status": {"active": 1, "completed": 0, "revoked": 0}},
      "orders": {"total": 1, "by_status": {"pending": 0, "completed": 1, "failed": 0, "cancelled": 0, "refunded": 0}}
    },
    "recent_users": [
      {"id": 5, "name": "Rana Example", "email": "rana@example.com", "role": "student", "status": "active", "avatar": null, "locale": "en", "email_verified_at": "2026-12-17T11:00:00.000000Z", "requires_email_verification": false, "created_at": "2026-12-17T10:55:00.000000Z", "updated_at": "2026-12-17T11:00:00.000000Z"}
    ],
    "recent_courses": [
      {"id": 1, "title": "Laravel Basics", "slug": "laravel-basics", "status": "published", "enrollments_count": 1, "updated_at": "2026-12-17T12:00:00.000000Z"}
    ],
    "recent_enrollments": [
      {"id": 8, "student_id": 5, "course_id": 1, "status": "active", "order_id": 12, "enrolled_at": "2026-12-17T12:02:00.000000Z", "completed_at": null, "revoked_at": null, "course": {"id": 1, "title": "Laravel Basics", "slug": "laravel-basics", "status": "published", "deleted": false}}
    ],
    "recent_orders": [
      {"id": 12, "student_id": 5, "course_id": 1, "course_title": "Laravel Basics", "course_deleted": false, "status": "completed", "amount": "24.99", "currency": "USD", "platform_fee": "5.00", "instructor_earning": "19.99", "created_at": "2026-12-17T12:01:00.000000Z", "completed_at": "2026-12-17T12:02:00.000000Z", "refunded_at": null}
    ],
    "platform_revenue": [
      {"currency": "USD", "paid_orders": 1, "gross_sales": "24.99", "platform_fees": "5.00", "instructor_earnings": "19.99"}
    ]
  },
  "meta": {
    "user_limit": 1,
    "course_limit": 1,
    "enrollment_limit": 1,
    "order_limit": 1,
    "revenue_from": "2026-12-01",
    "revenue_to": "2026-12-31",
    "revenue_timezone": "UTC"
  }
}
```

### Check filters and permissions

- Use a date range without paid orders. Expect `200` with `platform_revenue: []` and unchanged counts and previews.
- Reduce `order_limit` to 1. Expect at most one recent order, with totals and platform revenue still covering their full scopes.
- Without a session expect `401`. An instructor, student, or suspended admin receives `403`.
- Send `GET /api/admin/dashboard?user_limit=0&revenue_from=2026-12-31&revenue_to=2026-12-01`. Expect `422` with field errors.

## Full code

These snapshots contain the dashboard, shared components, route wiring, and tests.

### `server/app/Http/Requests/Dashboard/ShowAdminDashboardRequest.php`

```php
<?php

namespace App\Http\Requests\Dashboard;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;

class ShowAdminDashboardRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('manage', User::class);
    }

    public function rules(): array
    {
        $limit = ['sometimes', 'integer', 'between:1,50'];
        $to = ['sometimes', 'required', 'date_format:Y-m-d'];

        if ($this->filled('revenue_from')) {
            $to[] = 'after_or_equal:revenue_from';
        }

        return [
            'user_limit' => $limit,
            'course_limit' => $limit,
            'enrollment_limit' => $limit,
            'order_limit' => $limit,
            'revenue_from' => ['sometimes', 'required', 'date_format:Y-m-d'],
            'revenue_to' => $to,
        ];
    }
}
```

### `server/app/Http/Controllers/Dashboard/AdminDashboardController.php`

```php
<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Http\Requests\Dashboard\ShowAdminDashboardRequest;
use App\Http\Resources\Dashboard\AdminDashboardResource;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Order;
use App\Models\User;
use App\Services\Dashboard\CourseOrderRevenue;
use Illuminate\Database\Eloquent\Builder;

class AdminDashboardController extends Controller
{
    public function show(ShowAdminDashboardRequest $request, CourseOrderRevenue $revenue): AdminDashboardResource
    {
        $userLimit = $request->integer('user_limit', 10);
        $courseLimit = $request->integer('course_limit', 10);
        $enrollmentLimit = $request->integer('enrollment_limit', 10);
        $orderLimit = $request->integer('order_limit', 10);
        $from = $request->validated('revenue_from');
        $to = $request->validated('revenue_to');

        $usersByRole = $this->counts(User::query(), 'role', ['student', 'instructor', 'admin']);
        $usersByStatus = $this->counts(User::query(), 'status', ['active', 'suspended']);
        $coursesByStatus = $this->counts(Course::query(), 'status', ['draft', 'pending_review', 'published', 'rejected', 'archived']);
        $enrollmentsByStatus = $this->counts(Enrollment::query(), 'status', ['active', 'completed', 'revoked']);
        $ordersByStatus = $this->counts(Order::query(), 'status', ['pending', 'completed', 'failed', 'cancelled', 'refunded']);

        return (new AdminDashboardResource([
            'totals' => [
                'users' => ['total' => array_sum($usersByRole), 'by_role' => $usersByRole, 'by_status' => $usersByStatus],
                'courses' => ['total' => array_sum($coursesByStatus), 'by_status' => $coursesByStatus],
                'enrollments' => ['total' => array_sum($enrollmentsByStatus), 'by_status' => $enrollmentsByStatus],
                'orders' => ['total' => array_sum($ordersByStatus), 'by_status' => $ordersByStatus],
            ],
            'users' => User::query()->latest('created_at')->orderByDesc('id')->limit($userLimit)
                ->get(['id', 'name', 'email', 'role', 'status', 'avatar', 'locale', 'email_verified_at', 'created_at', 'updated_at']),
            'courses' => Course::query()->select('id', 'title', 'slug', 'status', 'updated_at')->withCount('enrollments')
                ->latest('updated_at')->orderByDesc('id')->limit($courseLimit)->get(),
            'enrollments' => Enrollment::query()->with('course:id,title,slug,status,deleted_at')
                ->latest('enrolled_at')->orderByDesc('id')->limit($enrollmentLimit)->get(),
            'orders' => Order::query()->with('course:id,title,deleted_at')
                ->latest('created_at')->orderByDesc('id')->limit($orderLimit)
                ->get(['id', 'student_id', 'course_id', 'status', 'amount', 'currency', 'platform_fee',
                    'instructor_earning', 'created_at', 'completed_at', 'refunded_at']),
            'revenue' => $revenue->summarize($from, $to),
        ]))->additional([
            'meta' => [
                'user_limit' => $userLimit,
                'course_limit' => $courseLimit,
                'enrollment_limit' => $enrollmentLimit,
                'order_limit' => $orderLimit,
                'revenue_from' => $from,
                'revenue_to' => $to,
                'revenue_timezone' => 'UTC',
            ],
        ]);
    }

    private function counts(Builder $query, string $column, array $values): array
    {
        $counts = $query->select($column)->selectRaw('count(*) as total')
            ->groupBy($column)->pluck('total', $column);
        $result = [];

        foreach ($values as $value) {
            $result[$value] = (int) ($counts[$value] ?? 0);
        }

        return $result;
    }
}
```

### `server/app/Http/Resources/Dashboard/AdminDashboardResource.php`

```php
<?php

namespace App\Http\Resources\Dashboard;

use App\Http\Resources\Admin\ManagedUserResource;
use App\Http\Resources\Enrollment\EnrollmentResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminDashboardResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'totals' => $this->resource['totals'],
            'recent_users' => ManagedUserResource::collection($this->resource['users']),
            'recent_courses' => DashboardCourseSummaryResource::collection($this->resource['courses']),
            'recent_enrollments' => EnrollmentResource::collection($this->resource['enrollments']),
            'recent_orders' => AdminDashboardOrderResource::collection($this->resource['orders']),
            'platform_revenue' => DashboardEarningsResource::collection($this->resource['revenue']),
        ];
    }
}
```

### `server/app/Http/Resources/Dashboard/AdminDashboardOrderResource.php`

```php
<?php

namespace App\Http\Resources\Dashboard;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminDashboardOrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'student_id' => $this->student_id,
            'course_id' => $this->course_id,
            'course_title' => $this->course->title,
            'course_deleted' => $this->course->trashed(),
            'status' => $this->status,
            'amount' => $this->amount,
            'currency' => $this->currency,
            'platform_fee' => $this->platform_fee,
            'instructor_earning' => $this->instructor_earning,
            'created_at' => $this->created_at?->toISOString(),
            'completed_at' => $this->completed_at?->toISOString(),
            'refunded_at' => $this->refunded_at?->toISOString(),
        ];
    }
}
```

### `server/app/Http/Resources/Dashboard/DashboardCourseSummaryResource.php`

```php
<?php

namespace App\Http\Resources\Dashboard;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DashboardCourseSummaryResource extends JsonResource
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

### `server/app/Http/Resources/Admin/ManagedUserResource.php`

```php
<?php

namespace App\Http\Resources\Admin;

use App\Http\Resources\Auth\UserResource;
use Illuminate\Http\Request;

class ManagedUserResource extends UserResource
{
    public function toArray(Request $request): array
    {
        return [
            ...parent::toArray($request),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
            'instructor_profile' => $this->whenLoaded('instructorProfile', fn () => [
                'id' => $this->instructorProfile->id,
                'headline' => $this->instructorProfile->headline,
                'approval_status' => $this->instructorProfile->approval_status,
            ]),
        ];
    }
}
```

### `server/app/Http/Resources/Enrollment/EnrollmentResource.php`

```php
<?php

namespace App\Http\Resources\Enrollment;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EnrollmentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'student_id' => $this->student_id,
            'course_id' => $this->course_id,
            'status' => $this->status,
            'order_id' => $this->when($request->user()->id === $this->student_id || $request->user()->role === 'admin', $this->order_id),
            'enrolled_at' => $this->enrolled_at?->toISOString(),
            'completed_at' => $this->completed_at?->toISOString(),
            'revoked_at' => $this->revoked_at?->toISOString(),
            'course' => $this->whenLoaded('course', fn () => [
                'id' => $this->course->id,
                'title' => $this->course->title,
                'slug' => $this->course->slug,
                'status' => $this->course->status,
                'deleted' => $this->course->trashed(),
            ]),
        ];
    }
}
```

### `server/app/Services/Dashboard/CourseOrderRevenue.php`

```php
<?php

namespace App\Services\Dashboard;

use App\Models\Order;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

class CourseOrderRevenue
{
    public function summarize(?string $from, ?string $to, ?int $instructorId = null): Collection
    {
        $orders = Order::query()->where('status', 'completed')->where('amount', '>', 0)
            ->whereNotNull('completed_at')->whereNull('refunded_at');

        if ($instructorId !== null) {
            $orders->whereHas('course', fn (Builder $course) => $course->withTrashed()->where('instructor_id', $instructorId));
        }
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

### `server/app/Http/Controllers/Dashboard/InstructorDashboardController.php`

```php
<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Http\Requests\Dashboard\ShowInstructorDashboardRequest;
use App\Http\Resources\Dashboard\InstructorDashboardResource;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Submission;
use App\Services\Dashboard\CourseOrderRevenue;
use Illuminate\Database\Eloquent\Builder;

class InstructorDashboardController extends Controller
{
    public function show(ShowInstructorDashboardRequest $request, CourseOrderRevenue $revenue): InstructorDashboardResource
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
            'earnings' => $revenue->summarize($from, $to, $instructorId),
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
            'courses' => DashboardCourseSummaryResource::collection($this->resource['courses']),
            'recent_enrollments' => InstructorDashboardEnrollmentResource::collection($this->resource['enrollments']),
            'pending_submissions' => PendingDashboardSubmissionResource::collection($this->resource['submissions']),
            'earnings' => DashboardEarningsResource::collection($this->resource['earnings']),
        ];
    }
}
```

### `server/routes/api/admin.php`

```php
<?php

use App\Http\Controllers\Admin\InstructorController;
use App\Http\Controllers\Admin\InstructorProfileReviewController;
use App\Http\Controllers\Admin\UserManagementController;
use App\Http\Controllers\Admin\CategoryController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Course\CourseController;
use App\Http\Controllers\Lesson\LessonController;
use App\Http\Controllers\Lesson\ResourceController;
use App\Http\Controllers\Lesson\TaskController;
use App\Http\Controllers\Submission\SubmissionController;
use App\Http\Controllers\Enrollment\EnrollmentController;
use App\Http\Controllers\Progress\LessonProgressController;
use App\Http\Controllers\Order\OrderController;
use App\Http\Controllers\Review\ManageReviewController;
use App\Http\Controllers\Review\ManageReviewReportController;
use App\Http\Controllers\Subscription\SubscriptionController;
use App\Http\Controllers\Dashboard\AdminDashboardController;

Route::prefix('admin')->name('admin.')->middleware('admin')->group(function () {
    Route::get('dashboard', [AdminDashboardController::class, 'show'])
        ->middleware('cache.headers:private;no_store')->name('dashboard.show');
    Route::apiResource('users', UserManagementController::class)->only(['index', 'show']);
    Route::patch('users/{user}/status', [UserManagementController::class, 'updateStatus'])->name('users.status');
    Route::apiResource('instructor-profiles', InstructorProfileReviewController::class)->only(['index', 'show']);
    Route::patch('instructor-profiles/{instructor_profile}/approval', [InstructorProfileReviewController::class, 'decide'])
        ->name('instructor-profiles.approval');
    Route::apiResource('subscriptions', SubscriptionController::class)->only(['index', 'show']);
    Route::apiResource('orders', OrderController::class)->only(['index', 'show']);
    Route::apiResource('review-reports', ManageReviewReportController::class)->only(['index', 'show']);
    Route::patch('review-reports/{review_report}', [ManageReviewReportController::class, 'update'])
        ->name('review-reports.update');
    Route::apiResource('courses.reviews', ManageReviewController::class)->only('index');
    Route::patch('courses/{course}/reviews/{review}/visibility', [ManageReviewController::class, 'moderate'])
        ->scopeBindings()->name('courses.reviews.visibility');
    Route::get('courses/{course}/enrollments/{enrollment}/progress', [LessonProgressController::class, 'index'])
        ->scopeBindings()->name('courses.enrollments.progress.index');
    Route::apiResource('courses.enrollments', EnrollmentController::class)->only(['index', 'show', 'update'])->scoped();
    Route::apiResource('categories', CategoryController::class);
    Route::apiResource('courses', CourseController::class);
    Route::apiResource('courses.lessons', LessonController::class)->scoped();
    Route::apiResource('courses.lessons.resources', ResourceController::class)->scoped();
    Route::apiResource('courses.lessons.tasks', TaskController::class)->scoped();
    Route::apiResource('courses.lessons.tasks.submissions', SubmissionController::class)
        ->only(['index', 'show', 'update'])->scoped();
    Route::apiResource('instructors', InstructorController::class)->only('store');
});
```

### `server/tests/Feature/Dashboard/AdminDashboardTest.php`

```php
<?php

namespace Tests\Feature\Dashboard;

use App\Models\Category;
use App\Models\Course;
use App\Models\Order;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminDashboardTest extends TestCase
{
    use RefreshDatabase;

    private const URL = '/api/admin/dashboard';

    public function test_only_active_admins_can_view_the_dashboard_and_filters_are_validated(): void
    {
        $this->getJson(self::URL)->assertUnauthorized();
        $instructor = User::factory()->create(['role' => 'instructor']);
        $instructor->instructorProfile()->create(['approval_status' => 'approved']);

        foreach ([$instructor, User::factory()->create(),
            User::factory()->create(['role' => 'admin', 'status' => 'suspended'])] as $blocked) {
            $this->signInAs($blocked)->getJson(self::URL)->assertForbidden();
        }

        $this->signInAs(User::factory()->create(['role' => 'admin']))
            ->getJson(self::URL.'?user_limit=0&course_limit=bad&enrollment_limit=51&order_limit=0&revenue_from=2026-12-17&revenue_to=2026-12-16')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['user_limit', 'course_limit', 'enrollment_limit', 'order_limit', 'revenue_to']);
        $this->getJson(self::URL.'?revenue_from=2026-02-30')->assertUnprocessable()
            ->assertJsonValidationErrors('revenue_from');

        $response = $this->getJson(self::URL)->assertOk()
            ->assertJsonPath('data.totals.users.total', 4)
            ->assertJsonPath('data.totals.users.by_role.admin', 2)
            ->assertJsonPath('data.totals.users.by_status.suspended', 1)
            ->assertJsonPath('data.totals.courses.total', 0)
            ->assertJsonPath('data.totals.enrollments.total', 0)
            ->assertJsonPath('data.totals.orders.total', 0)
            ->assertJsonCount(0, 'data.platform_revenue');
        $this->assertStringContainsString('no-store', $response->headers->get('Cache-Control'));
    }

    public function test_global_totals_and_previews_keep_history_without_returning_payment_identifiers(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $firstOwner = User::factory()->create(['role' => 'instructor']);
        $secondOwner = User::factory()->create(['role' => 'instructor']);
        $student = User::factory()->create(['created_at' => now()->addMinute()]);
        $deletedStudent = User::factory()->create(['created_at' => now()->addMinutes(2)]);
        $category = Category::create(['name' => 'Development', 'slug' => 'development']);
        $first = $this->course($category, $firstOwner, 'first', 'published');
        $second = $this->course($category, $secondOwner, 'second', 'draft');
        $deleted = $this->course($category, $firstOwner, 'deleted', 'archived');

        $first->enrollments()->create(['student_id' => $student->id, 'status' => 'active']);
        $second->enrollments()->create(['student_id' => $student->id, 'status' => 'completed']);
        $recentEnrollment = $deleted->enrollments()->create([
            'student_id' => $deletedStudent->id, 'status' => 'revoked', 'enrolled_at' => now()->addMinute(),
        ]);

        $this->order($first, $student, ['status' => 'failed']);
        $this->order($second, $student, ['status' => 'pending']);
        $recentOrder = $this->order($deleted, $deletedStudent, [
            'status' => 'refunded', 'refunded_at' => now(), 'stripe_session_id' => 'cs_fixture',
            'stripe_payment_intent_id' => 'pi_fixture',
        ]);
        $deleted->delete();
        $deletedStudent->delete();

        $this->signInAs($admin)->getJson(self::URL.'?user_limit=1&course_limit=1&enrollment_limit=1&order_limit=1')
            ->assertOk()->assertJsonPath('data.totals.users.total', 4)
            ->assertJsonPath('data.totals.users.by_role.instructor', 2)
            ->assertJsonPath('data.totals.courses.total', 2)
            ->assertJsonPath('data.totals.courses.by_status.draft', 1)
            ->assertJsonPath('data.totals.enrollments.total', 3)
            ->assertJsonPath('data.totals.enrollments.by_status.revoked', 1)
            ->assertJsonPath('data.totals.orders.total', 3)
            ->assertJsonPath('data.totals.orders.by_status.refunded', 1)
            ->assertJsonCount(1, 'data.recent_users')->assertJsonPath('data.recent_users.0.id', $student->id)
            ->assertJsonMissingPath('data.recent_users.0.password')
            ->assertJsonCount(1, 'data.recent_courses')->assertJsonPath('data.recent_courses.0.id', $second->id)
            ->assertJsonCount(1, 'data.recent_enrollments')->assertJsonPath('data.recent_enrollments.0.id', $recentEnrollment->id)
            ->assertJsonPath('data.recent_enrollments.0.course.deleted', true)
            ->assertJsonCount(1, 'data.recent_orders')->assertJsonPath('data.recent_orders.0.id', $recentOrder->id)
            ->assertJsonPath('data.recent_orders.0.course_deleted', true)
            ->assertJsonMissingPath('data.recent_orders.0.stripe_session_id')
            ->assertJsonMissingPath('data.recent_orders.0.stripe_payment_intent_id')
            ->assertJsonCount(0, 'data.platform_revenue');
    }

    public function test_platform_revenue_sums_recorded_fees_across_owners_and_currencies(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $firstOwner = User::factory()->create(['role' => 'instructor']);
        $secondOwner = User::factory()->create(['role' => 'instructor']);
        $student = User::factory()->create();
        $category = Category::create(['name' => 'Development', 'slug' => 'development']);
        $first = $this->course($category, $firstOwner, 'first');
        $deleted = $this->course($category, $secondOwner, 'deleted');
        $date = ['completed_at' => '2026-12-17 12:00:00'];

        $this->order($first, $student, ['completed_at' => '2026-12-17 00:00:00']);
        $this->order($deleted, $student, [
            'completed_at' => '2026-12-17 23:59:59', 'amount' => '10.01', 'platform_fee' => '2.00', 'instructor_earning' => '8.01',
        ]);
        $deleted->delete();
        $this->order($first, $student, ['currency' => 'EUR'] + $date);
        $this->order($first, $student, ['completed_at' => '2026-12-16 23:59:59']);
        $this->order($first, $student, ['completed_at' => '2026-12-18 00:00:00']);
        $this->order($first, $student, ['status' => 'pending'] + $date);
        $this->order($first, $student, ['status' => 'refunded', 'refunded_at' => now()] + $date);
        $this->order($first, $student, ['refunded_at' => now()] + $date);
        $this->order($first, $student, ['completed_at' => null]);
        $this->order($first, $student, ['amount' => '0.00', 'platform_fee' => '0.00', 'instructor_earning' => '0.00'] + $date);

        $this->signInAs($admin)->getJson(self::URL.'?revenue_from=2026-12-17&revenue_to=2026-12-17&order_limit=1')
            ->assertOk()->assertJsonPath('meta.revenue_timezone', 'UTC')
            ->assertJsonPath('data.totals.orders.total', 10)->assertJsonCount(1, 'data.recent_orders')
            ->assertJsonCount(2, 'data.platform_revenue')
            ->assertJsonPath('data.platform_revenue.0.currency', 'EUR')
            ->assertJsonPath('data.platform_revenue.0.platform_fees', '5.00')
            ->assertJsonPath('data.platform_revenue.1.currency', 'USD')
            ->assertJsonPath('data.platform_revenue.1.paid_orders', 2)
            ->assertJsonPath('data.platform_revenue.1.gross_sales', '35.00')
            ->assertJsonPath('data.platform_revenue.1.platform_fees', '7.00')
            ->assertJsonPath('data.platform_revenue.1.instructor_earnings', '28.00');

        $this->getJson(self::URL)->assertOk()->assertJsonPath('data.platform_revenue.1.paid_orders', 4)
            ->assertJsonPath('data.platform_revenue.1.platform_fees', '17.00');
    }

    private function course(Category $category, User $owner, string $slug, string $status = 'published'): Course
    {
        return $owner->courses()->create([
            'title' => $slug, 'slug' => $slug, 'category_id' => $category->id,
            'status' => $status, 'description' => 'Description',
        ]);
    }

    private function order(Course $course, User $student, array $attributes): Order
    {
        return $course->orders()->create($attributes + [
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
