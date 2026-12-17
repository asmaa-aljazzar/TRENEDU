# Course enrollments API

See [Course orders and Stripe Checkout](step-5-orders.md) for the later paid order and webhook implementation.

The API adds learner enrollment and history, instructor course rosters, and admin access management using the existing Enrollment and Order models. No migration or dependency is required.

## Commands and files

Run from server with PHP 8.4.1+ and required extensions. These scaffolding commands describe files already implemented.

```powershell
php artisan make:controller Enrollment/EnrollmentController --api
php artisan make:request Enrollment/StoreEnrollmentRequest
php artisan make:request Enrollment/IndexEnrollmentRequest
php artisan make:request Enrollment/UpdateEnrollmentRequest
php artisan make:resource Enrollment/EnrollmentResource
php artisan make:policy EnrollmentPolicy --model=Enrollment
php artisan make:test Enrollment/EnrollmentTest
php artisan route:list --path=enrollments
php artisan test --filter=EnrollmentTest
```

| File relative to server | Responsibility |
| --- | --- |
| app/Policies/EnrollmentPolicy.php | Learner roles, publication, own-course exclusion, course ownership and admin access management. Laravel discovers the conventional policy automatically. |
| app/Http/Requests/Enrollment/StoreEnrollmentRequest.php | Authorizes self-enrollment and rejects protected account, payment and status fields. |
| app/Http/Requests/Enrollment/IndexEnrollmentRequest.php | Authorizes learner history or instructor/admin rosters and validates pagination/status filters. |
| app/Http/Requests/Enrollment/UpdateEnrollmentRequest.php | Authorizes admin changes and validates status. |
| app/Http/Resources/Enrollment/EnrollmentResource.php | Explicit safe enrollment response with minimal course context. |
| app/Http/Controllers/Enrollment/EnrollmentController.php | Lists, idempotent enrollment, order qualification, history and admin transitions. |
| routes/api/student.php | Learner collection/show and course enrollment creation. |
| routes/api/instructor.php | Course-scoped read access for approved instructors. |
| routes/api/admin.php | Course-scoped admin reads and status updates. |
| tests/Feature/Enrollment/EnrollmentTest.php | Integration checks. |

## Rules

Learners are active students or instructors taking another instructor's course. Existing auth:sanctum, active and student email-verification middleware applies. Admins use the admin prefix for management. Instructors cannot enroll in their own course. A new enrollment requires a published, nondeleted course.

Free courses grant access immediately. Paid courses require a matching order for this learner/course, with status=completed, completed_at set, refunded_at=null, positive amount and the same currency as the course. The server selects the latest qualifying order. No student-supplied order ID or payment amount is trusted. The order amount need not equal today's catalog price, which supports earlier purchases and discounts. Clients cannot create or complete orders through this API.

Repeated POST returns the same active/completed enrollment with 200. New enrollment returns 201. A revoked record returns 409 and requires an admin to restore it, preventing repeated free enrollment from bypassing a revocation. The unique student/course record is reused, and progress/history is retained.

Approved instructors can read enrollments in their own nondeleted courses and cannot change access. Active admins can read any course roster and set active, completed or revoked. Completion is a manual admin action in this version. Automatic completion based on lesson progress is a later feature. No API deletes enrollment rows or creates enrollments on another user's behalf.

Revocation sets revoked_at once and preserves an existing completed_at. Restoration clears revoked_at. Setting active clears completed_at, while setting completed initializes it once. Status changes preserve enrolled_at and lesson-progress records. A linked paid enrollment requires a qualifying order when an admin sets active/completed, even if the current course is free. A repurchase may replace the granting order link while old orders remain stored. An original free enrollment with order_id=null retains its free grant when the catalog price increases later. Restoring access requires an active, nondeleted eligible learner and excludes the course owner. Admin restoration does not publish a course.

The course and enrollment are locked during access changes. Paid order qualification also locks the selected order. Submission creation already locks the same course/enrollment, coordinating revocation with new attempts through these APIs. A future payment/refund service must update order state and revoke access in a consistent transaction. This feature does not implement Stripe checkout, webhooks or automatic refund processing. Existing active records are returned idempotently without treating the enrollment request as a refund reconciliation job.

Learner history remains readable when a course becomes unpublished or is soft-deleted. It exposes the course's title, slug, status and deletion flag without lesson content or other students' details. Manager course-scoped routes use normal binding and return 404 for deleted courses. Instructors receive no order_id in enrollment responses. Learners see their own order ID, and admins can see it for support. Payment secrets and student emails are absent.

## Routes

| Method | URL | Authorization and success |
| --- | --- | --- |
| POST | /api/student/courses/{course}/enrollments | Self-enroll, 201 or existing 200 |
| GET | /api/student/enrollments | Own history, 200 |
| GET | /api/student/enrollments/{enrollment} | Own record, 200 |
| GET | /api/instructor/courses/{course}/enrollments | Owned course roster, 200 |
| GET | /api/instructor/courses/{course}/enrollments/{enrollment} | Owned course enrollment, 200 |
| GET | /api/admin/courses/{course}/enrollments | Course roster, 200 |
| GET | /api/admin/courses/{course}/enrollments/{enrollment} | Course enrollment, 200 |
| PUT/PATCH | /api/admin/courses/{course}/enrollments/{enrollment} | Set access status, 200 |

Manager routes use scoped resource binding so an enrollment from another course returns 404. Learner item access to another account's enrollment returns 403. Lists sort by ID ascending, default to 15 rows, and accept per_page from 1 to 100, positive page, and optional status=active/completed/revoked.

## API testing

Use http://localhost:8000 as the base URL and the [authentication setup](step-4-authentication.md). Initialize GET /sanctum/csrf-cookie, log in and preserve the session cookie. Every request sends Accept application/json and Origin http://localhost:5173. JSON writes also send Content-Type application/json and X-XSRF-TOKEN containing the URL-decoded cookie token. Refresh cookies and log in again when switching roles.

Create and publish a course through the existing admin/instructor APIs. Use price=0 for the free-enrollment flow. Paid tests require a completed order from trusted backend test data. The automated suite creates isolated order fixtures without sending payments or changing your application database.

### Join a course

POST `/api/student/courses/1/enrollments`

```json
{}
```

Expected 201 and Location pointing to `/api/student/enrollments/8`. Example IDs/times vary.

```json
{"data":{"id":8,"student_id":4,"course_id":1,"status":"active","order_id":null,"enrolled_at":"2026-12-17T12:00:00.000000Z","completed_at":null,"revoked_at":null,"course":{"id":1,"title":"Laravel Basics","slug":"laravel-basics","status":"published","deleted":false}}}
```

For a paid course with a qualifying order, the same request returns its server-selected order_id. Repeating an active/completed enrollment returns 200 and the same ID. A paid course with no qualifying order returns 409.

```json
{"message":"A completed, unrefunded order is required for this course."}
```

### List and show learner history

GET `/api/student/enrollments?per_page=15&page=1&status=active` has no body. Expected 200 contains the same enrollment fields in data[], with Laravel links and meta pagination. Student IDs supplied in query parameters cannot expand the caller's results.

GET `/api/student/enrollments/8` has no body and returns 200 with the enrollment resource shown above. Revoked and completed records remain in history. Deleted course context sets course.deleted=true.

### Instructor roster

GET `/api/instructor/courses/1/enrollments?per_page=15&page=1` has no body. Expected 200 contains enrollment resources under data[] plus links/meta. order_id is omitted from instructor responses.

GET `/api/instructor/courses/1/enrollments/8` has no body. Expected 200 contains the single resource under data. The instructor must own course 1 and have an approved profile.

### Admin roster

GET `/api/admin/courses/1/enrollments` or GET `/api/admin/courses/1/enrollments/8` has no body. Expected 200 contains the paginated collection or single resource respectively, including order_id. Admins can use the same pagination/status filters.

### Revoke access

PATCH `/api/admin/courses/1/enrollments/8`

```json
{"status":"revoked"}
```

Expected 200 contains the full resource with status=revoked and revoked_at set. Enrollment/progress rows remain stored. Student submission requests then receive 403, and self-enrollment POST returns 409.

### Restore or mark completed

PUT or PATCH `/api/admin/courses/1/enrollments/8`

```json
{"status":"active"}
```

Expected 200 contains status=active, revoked_at=null and completed_at=null. Linked paid access is rechecked before restoration.

```json
{"status":"completed"}
```

This body on the same admin update endpoint returns 200 with status=completed, completed_at set and revoked_at=null. Course submission eligibility accepts completed as well as active enrollment.

### Errors

Guests receive 401. Unauthorized roles, unverified students, suspended accounts, another learner's history, instructor cross-course access and self-enrollment in an owned/unpublished course return 403. Missing/deleted course bindings or mismatched nested enrollments return 404. Unsupported learner/instructor update methods return 405. Revoked self-enrollment, missing qualifying order or ineligible admin restoration returns 409. Stale CSRF state returns 419. Invalid pagination/status and supplied protected IDs or timestamps return 422 with field errors.

## Verification and full code

Tests cover free and paid grants, repeated requests, protected fields, private history, soft-deleted course history, instructor ownership, admin transitions, preserved progress, submission revocation, refunded-order restoration, role and publication checks, scoped binding, instructor participation as a learner and CSRF. Tests use SQLite in memory. Live MySQL concurrency, payment integration and browser/Postman operation remain unverified.

The following snapshots contain all implementation files, route wiring and tests.

[Postman collection](../../server/tests/Postman/TRENEDU-enrollments.postman_collection.json) provides the same requests. Select reviewer credentials and use an admin for status updates. The collection has not been executed using Postman CLI.

### server/app/Policies/EnrollmentPolicy.php

```php
<?php

namespace App\Policies;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\User;

class EnrollmentPolicy
{
    public function learn(User $user): bool
    {
        return $user->status === 'active' && in_array($user->role, ['student', 'instructor'], true);
    }

    public function create(User $user, Course $course): bool
    {
        return $this->learn($user) && ! $course->trashed()
            && $course->status === 'published' && $course->instructor_id !== $user->id;
    }

    public function review(User $user, Course $course): bool
    {
        return ! $course->trashed() && $user->can('view', $course);
    }

    public function view(User $user, Enrollment $enrollment): bool
    {
        return ($this->learn($user) && $enrollment->student_id === $user->id)
            || $this->review($user, $enrollment->course);
    }

    public function update(User $user, Enrollment $enrollment): bool
    {
        return $user->status === 'active' && $user->role === 'admin' && ! $enrollment->course->trashed();
    }
}
```

### server/app/Http/Requests/Enrollment/StoreEnrollmentRequest.php

```php
<?php

namespace App\Http\Requests\Enrollment;

use App\Models\Enrollment;
use Illuminate\Foundation\Http\FormRequest;

class StoreEnrollmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('create', [Enrollment::class, $this->route('course')]);
    }

    public function rules(): array
    {
        return array_fill_keys(['student_id', 'course_id', 'order_id', 'status', 'enrolled_at', 'completed_at', 'revoked_at'], ['prohibited']);
    }
}
```

### server/app/Http/Requests/Enrollment/IndexEnrollmentRequest.php

```php
<?php

namespace App\Http\Requests\Enrollment;

use App\Models\Enrollment;
use Illuminate\Foundation\Http\FormRequest;

class IndexEnrollmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->routeIs('student.*')
            ? $this->user()->can('learn', Enrollment::class)
            : $this->user()->can('review', [Enrollment::class, $this->route('course')]);
    }

    public function rules(): array
    {
        return [
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'status' => ['sometimes', 'in:active,completed,revoked'],
        ];
    }
}
```

### server/app/Http/Requests/Enrollment/UpdateEnrollmentRequest.php

```php
<?php

namespace App\Http\Requests\Enrollment;

use Illuminate\Foundation\Http\FormRequest;

class UpdateEnrollmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('enrollment'));
    }

    public function rules(): array
    {
        return [
            'status' => ['required', 'in:active,completed,revoked'],
            'student_id' => ['prohibited'],
            'course_id' => ['prohibited'],
            'order_id' => ['prohibited'],
            'completed_at' => ['prohibited'],
            'revoked_at' => ['prohibited'],
            'enrolled_at' => ['prohibited'],
        ];
    }
}
```

### server/app/Http/Resources/Enrollment/EnrollmentResource.php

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

### server/app/Http/Controllers/Enrollment/EnrollmentController.php

```php
<?php

namespace App\Http\Controllers\Enrollment;

use App\Http\Controllers\Controller;
use App\Http\Requests\Enrollment\IndexEnrollmentRequest;
use App\Http\Requests\Enrollment\StoreEnrollmentRequest;
use App\Http\Requests\Enrollment\UpdateEnrollmentRequest;
use App\Http\Resources\Enrollment\EnrollmentResource;
use App\Models\Course;
use App\Models\Enrollment;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class EnrollmentController extends Controller
{
    public function mine(IndexEnrollmentRequest $request): AnonymousResourceCollection
    {
        return $this->listing($request, $request->user()->enrollments());
    }

    public function index(IndexEnrollmentRequest $request, Course $course): AnonymousResourceCollection
    {
        return $this->listing($request, $course->enrollments());
    }

    private function listing(IndexEnrollmentRequest $request, HasMany $query): AnonymousResourceCollection
    {
        if ($request->has('status')) {
            $query->where('status', $request->validated('status'));
        }

        return EnrollmentResource::collection($query->with('course')->orderBy('id')
            ->paginate($request->integer('per_page', 15))->withQueryString());
    }

    public function store(StoreEnrollmentRequest $request, Course $course): JsonResponse
    {
        [$enrollment, $created] = DB::transaction(function () use ($request, $course): array {
            $parent = Course::query()->lockForUpdate()->findOrFail($course->id);
            Gate::authorize('create', [Enrollment::class, $parent]);
            $existing = $parent->enrollments()->where('student_id', $request->user()->id)->lockForUpdate()->first();
            if ($existing !== null) {
                abort_if($existing->status === 'revoked' || $existing->revoked_at !== null, 409, 'Enrollment is revoked. Contact an administrator.');

                return [$existing, false];
            }
            $orderId = $this->qualifyingOrder($parent, $request->user()->id);

            return [$parent->enrollments()->create([
                'student_id' => $request->user()->id, 'order_id' => $orderId,
                'status' => 'active', 'enrolled_at' => now(),
            ]), true];
        });

        return (new EnrollmentResource($enrollment->refresh()->load('course')))->response()
            ->setStatusCode($created ? 201 : 200)
            ->header('Location', route('student.enrollments.show', $enrollment));
    }

    public function show(Request $request, Course $course, Enrollment $enrollment): EnrollmentResource
    {
        Gate::authorize('review', [Enrollment::class, $course]);
        Gate::authorize('view', $enrollment);

        return new EnrollmentResource($enrollment->load('course'));
    }

    public function showMine(Request $request, Enrollment $enrollment): EnrollmentResource
    {
        abort_unless($request->user()->id === $enrollment->student_id, 403);
        Gate::authorize('view', $enrollment);

        return new EnrollmentResource($enrollment->load('course'));
    }

    public function update(UpdateEnrollmentRequest $request, Course $course, Enrollment $enrollment): EnrollmentResource
    {
        $updated = DB::transaction(function () use ($request, $course, $enrollment): Enrollment {
            $parent = Course::query()->lockForUpdate()->findOrFail($course->id);
            $locked = $parent->enrollments()->lockForUpdate()->findOrFail($enrollment->id);
            $locked->setRelation('course', $parent);
            Gate::authorize('update', $locked);
            $status = $request->validated('status');
            if ($status !== 'revoked') {
                $student = $locked->student;
                abort_unless($student && ! $student->trashed() && $student->status === 'active'
                    && in_array($student->role, ['student', 'instructor'], true)
                    && $parent->instructor_id !== $student->id, 409, 'The learner is not eligible for access.');
                // Keep the original free grant if the catalog price changed later.
                if ($locked->order_id !== null) {
                    $locked->order_id = $this->qualifyingOrder($parent, $locked->student_id, true);
                }
            }
            $locked->status = $status;
            $locked->revoked_at = $status === 'revoked' ? ($locked->revoked_at ?? now()) : null;
            if ($status === 'completed') {
                $locked->completed_at ??= now();
            } elseif ($status === 'active') {
                $locked->completed_at = null;
            }
            $locked->save();

            return $locked;
        });

        return new EnrollmentResource($updated->refresh()->load('course'));
    }

    private function qualifyingOrder(Course $course, int $studentId, bool $requireOrder = false): ?int
    {
        if (! $requireOrder && $course->price === '0.00') {
            return null;
        }
        $order = $course->orders()->where('student_id', $studentId)->where('status', 'completed')
            ->whereNotNull('completed_at')->whereNull('refunded_at')->where('amount', '>', 0)
            ->where('currency', $course->currency)->orderByDesc('id')->lockForUpdate()->first();
        abort_unless($order, 409, 'A completed, unrefunded order is required for this course.');

        return $order->id;
    }
}
```

### server/routes/api/student.php

```php
<?php

use App\Http\Controllers\Submission\SubmissionController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Enrollment\EnrollmentController;

Route::prefix('student')->name('student.')->group(function () {
    Route::get('enrollments', [EnrollmentController::class, 'mine'])->name('enrollments.index');
    Route::get('enrollments/{enrollment}', [EnrollmentController::class, 'showMine'])->name('enrollments.show');
    Route::post('courses/{course}/enrollments', [EnrollmentController::class, 'store'])->name('courses.enrollments.store');
    Route::apiResource('courses.lessons.tasks.submissions', SubmissionController::class)
        ->only(['index', 'store', 'show'])->scoped();
});
```

### server/routes/api/instructor.php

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

Route::prefix('instructor')->name('instructor.')->can('teach', Course::class)->group(function () {
    Route::apiResource('courses.enrollments', EnrollmentController::class)->only(['index', 'show'])->scoped();
    Route::apiResource('courses', CourseController::class);
    Route::apiResource('courses.lessons', LessonController::class)->scoped();
    Route::apiResource('courses.lessons.resources', ResourceController::class)->scoped();
    Route::apiResource('courses.lessons.tasks', TaskController::class)->scoped();
    Route::apiResource('courses.lessons.tasks.submissions', SubmissionController::class)
        ->only(['index', 'show', 'update'])->scoped();
});
```

### server/routes/api/admin.php

```php
<?php

use App\Http\Controllers\Admin\InstructorController;
use App\Http\Controllers\Admin\CategoryController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Course\CourseController;
use App\Http\Controllers\Lesson\LessonController;
use App\Http\Controllers\Lesson\ResourceController;
use App\Http\Controllers\Lesson\TaskController;
use App\Http\Controllers\Submission\SubmissionController;
use App\Http\Controllers\Enrollment\EnrollmentController;

Route::prefix('admin')->name('admin.')->middleware('admin')->group(function () {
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

### server/tests/Feature/Enrollment/EnrollmentTest.php

```php
<?php

namespace Tests\Feature\Enrollment;

use App\Models\Category;
use App\Models\Course;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class EnrollmentTest extends TestCase
{
    use RefreshDatabase;

    public function test_free_enrollment_is_idempotent_and_protected_fields_are_rejected(): void
    {
        [$course, $student] = $this->scenario();
        $this->actingAs($student, 'web');
        $url = '/api/student/courses/'.$course->id.'/enrollments';
        $response = $this->postJson($url, [])->assertCreated()->assertJsonPath('data.status', 'active')
            ->assertJsonPath('data.order_id', null)->assertJsonPath('data.student_id', $student->id);
        $id = $response->json('data.id');
        $response->assertHeader('Location', route('student.enrollments.show', $id));
        $this->postJson($url, [])->assertOk()->assertJsonPath('data.id', $id);
        $this->assertDatabaseCount('enrollments', 1);
        $this->postJson($url, ['student_id' => 999, 'order_id' => 1, 'status' => 'completed'])
            ->assertUnprocessable()->assertJsonValidationErrors(['student_id', 'order_id', 'status']);
        $this->getJson('/api/student/enrollments/'.$id)->assertOk();
    }

    public function test_paid_enrollment_requires_a_matching_completed_unrefunded_order(): void
    {
        [$course, $student] = $this->scenario('25.00');
        $this->actingAs($student, 'web');
        $url = '/api/student/courses/'.$course->id.'/enrollments';
        $this->postJson($url, [])->assertConflict();
        $order = $course->orders()->create(['student_id' => $student->id, 'amount' => 25,
            'platform_fee' => 5, 'instructor_earning' => 20, 'status' => 'pending']);
        $this->postJson($url, [])->assertConflict();
        $order->update(['status' => 'completed', 'completed_at' => now(), 'refunded_at' => now()]);
        $this->postJson($url, [])->assertConflict();
        $order->update(['refunded_at' => null, 'student_id' => User::factory()->create()->id]);
        $this->postJson($url, [])->assertConflict();
        $order->update(['student_id' => $student->id]);
        $this->postJson($url, [])->assertCreated()->assertJsonPath('data.order_id', $order->id);
    }

    public function test_learner_lists_are_private_paginated_and_retain_deleted_course_history(): void
    {
        [$course, $student] = $this->scenario();
        $mine = $course->enrollments()->create(['student_id' => $student->id]);
        $other = $course->enrollments()->create(['student_id' => User::factory()->create()->id]);
        $this->actingAs($student, 'web')->getJson('/api/student/enrollments?per_page=1')
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $mine->id)->assertJsonPath('meta.total', 1);
        $this->getJson('/api/student/enrollments/'.$other->id)->assertForbidden();
        $this->getJson('/api/student/enrollments?per_page=101&page=0&status=bad')->assertUnprocessable();
        $course->delete();
        $this->getJson('/api/student/enrollments/'.$mine->id)->assertOk()->assertJsonPath('data.course.deleted', true);
    }

    public function test_instructor_reads_only_owned_course_enrollments_and_cannot_change_access(): void
    {
        [$course, $student, $owner] = $this->scenario();
        $enrollment = $course->enrollments()->create(['student_id' => $student->id]);
        $url = '/api/instructor/courses/'.$course->id.'/enrollments';
        $this->actingAs($owner, 'web')->getJson($url)->assertOk()->assertJsonCount(1, 'data');
        $this->getJson($url.'/'.$enrollment->id)->assertOk()->assertJsonMissingPath('data.order_id');
        $this->patchJson($url.'/'.$enrollment->id, ['status' => 'revoked'])->assertStatus(405);
        $other = User::factory()->create(['role' => 'instructor']);
        $other->instructorProfile()->create(['approval_status' => 'approved']);
        $this->app['auth']->forgetGuards();
        $this->actingAs($other, 'web')->getJson($url)->assertForbidden();
        $this->getJson($url.'/'.$enrollment->id)->assertForbidden();
        $this->getJson(str_replace('/instructor/', '/admin/', $url))->assertForbidden();
    }

    public function test_admin_revocation_blocks_submissions_and_restoration_preserves_progress(): void
    {
        [$course, $student] = $this->scenario();
        $enrollment = $course->enrollments()->create(['student_id' => $student->id]);
        $lesson = $course->lessons()->create(['title' => 'Lesson', 'position' => 1]);
        $task = $lesson->tasks()->create(['title' => 'Assignment', 'type' => 'assignment']);
        $progress = $enrollment->lessonProgress()->create(['lesson_id' => $lesson->id, 'completed_at' => now()]);
        $admin = User::factory()->create(['role' => 'admin']);
        $url = '/api/admin/courses/'.$course->id.'/enrollments/'.$enrollment->id;
        $this->actingAs($admin, 'web')->patchJson($url, ['status' => 'revoked'])->assertOk()->assertJsonPath('data.status', 'revoked');
        $this->assertNotNull($enrollment->fresh()->revoked_at);
        $this->app['auth']->forgetGuards();
        $this->actingAs($student, 'web')->postJson('/api/student/courses/'.$course->id.'/enrollments', [])->assertConflict();
        $this->postJson(
            '/api/student/courses/'.$course->id.'/lessons/'.$lesson->id.'/tasks/'.$task->id.'/submissions',
            ['answers' => ['text' => 'Work']]
        )->assertForbidden();
        $this->app['auth']->forgetGuards();
        $course->update(['price' => '25.00']);
        $this->actingAs($admin, 'web')->patchJson($url, ['status' => 'active'])->assertOk()->assertJsonPath('data.revoked_at', null);
        $this->patchJson($url, ['status' => 'completed'])->assertOk();
        $this->assertNotNull($enrollment->fresh()->completed_at);
        $this->assertNotNull($progress->fresh()->completed_at);
        $this->patchJson($url, ['status' => 'invalid'])->assertUnprocessable();
        $this->patchJson($url, ['status' => 'active', 'student_id' => 999])->assertUnprocessable();
    }

    public function test_paid_access_cannot_be_restored_after_refund_without_another_completed_order(): void
    {
        [$course, $student] = $this->scenario('25.00');
        $order = $course->orders()->create(['student_id' => $student->id, 'amount' => 25, 'platform_fee' => 5,
            'instructor_earning' => 20, 'status' => 'refunded', 'completed_at' => now(), 'refunded_at' => now()]);
        $enrollment = $course->enrollments()->create(['student_id' => $student->id, 'order_id' => $order->id,
            'status' => 'revoked', 'revoked_at' => now()]);
        $url = '/api/admin/courses/'.$course->id.'/enrollments/'.$enrollment->id;
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web')->patchJson($url, ['status' => 'active'])->assertConflict();
        $replacement = $course->orders()->create(['student_id' => $student->id, 'amount' => 25, 'platform_fee' => 5,
            'instructor_earning' => 20, 'status' => 'completed', 'completed_at' => now()]);
        $this->patchJson($url, ['status' => 'active'])->assertOk()->assertJsonPath('data.order_id', $replacement->id);
        $this->assertDatabaseHas('orders', ['id' => $order->id, 'status' => 'refunded']);
    }

    public function test_publication_roles_account_state_and_parent_binding_are_enforced(): void
    {
        [$course, $student, $owner] = $this->scenario();
        $url = '/api/student/courses/'.$course->id.'/enrollments';
        $this->postJson($url, [])->assertUnauthorized();
        $this->actingAs(User::factory()->unverified()->create(), 'web')->postJson($url, [])->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->actingAs($owner, 'web')->postJson($url, [])->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->actingAs($student, 'web');
        $course->update(['status' => 'draft']);
        $this->postJson($url, [])->assertForbidden();
        $course->update(['status' => 'published']);
        $this->postJson('/api/student/courses/99999/enrollments', [])->assertNotFound();
        $mine = $course->enrollments()->create(['student_id' => $student->id]);
        $otherCourse = Course::create(['instructor_id' => $owner->id, 'category_id' => $course->category_id,
            'title' => 'Other', 'slug' => 'other', 'description' => 'Other']);
        $this->app['auth']->forgetGuards();
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web')
            ->getJson('/api/admin/courses/'.$otherCourse->id.'/enrollments/'.$mine->id)->assertNotFound();
        $course->delete();
        $this->getJson('/api/admin/courses/'.$course->id.'/enrollments')->assertNotFound();
    }

    public function test_instructors_can_enroll_as_learners_and_csrf_is_required(): void
    {
        [$course] = $this->scenario();
        $learner = User::factory()->create(['role' => 'instructor']);
        $this->app['env'] = 'local';
        $this->actingAs($learner, 'web')->withHeader('Origin', 'http://localhost:5173');
        $url = '/api/student/courses/'.$course->id.'/enrollments';
        $this->withSession(['_token' => 'known'])->postJson($url, [])->assertStatus(419);
        $this->withSession(['_token' => 'known'])->withHeader('X-CSRF-TOKEN', 'known')->postJson($url, [])->assertCreated();
    }

    private function scenario(string $price = '0.00'): array
    {
        $owner = User::factory()->create(['role' => 'instructor']);
        $owner->instructorProfile()->create(['approval_status' => 'approved']);
        $category = Category::create(['name' => 'Development', 'slug' => 'development']);
        $course = $owner->courses()->create(['category_id' => $category->id, 'title' => 'Laravel',
            'slug' => 'laravel', 'description' => 'Learn Laravel', 'status' => 'published', 'price' => $price])->refresh();

        return [$course, User::factory()->create(), $owner];
    }
}
```
