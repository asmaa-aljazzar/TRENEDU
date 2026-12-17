# Review reports API

The API uses the existing `ReviewReport` model, `Review::reports()` relationship and database constraint allowing one report per reporter and review. Reports start pending. Admins can resolve or dismiss them and can use the separate review visibility API to hide or restore a review.

## Artisan commands

Run from `server` using a PHP version compatible with the installed dependencies. The scaffold files already exist. Use the final two commands to list routes and run the feature tests.

```powershell
rtk proxy php artisan make:policy ReviewReportPolicy --model=ReviewReport
rtk proxy php artisan make:controller Review/ReviewReportController
rtk proxy php artisan make:controller Review/ManageReviewReportController
rtk proxy php artisan make:request Review/StoreReviewReportRequest
rtk proxy php artisan make:request Review/IndexReviewReportRequest
rtk proxy php artisan make:request Review/DecideReviewReportRequest
rtk proxy php artisan make:resource Review/ReviewReportResource
rtk proxy php artisan make:test Review/ReviewReportTest
rtk proxy php artisan route:list --path=reports
rtk proxy php artisan test --filter=ReviewReportTest
```

## Files

| File under `server` | Purpose |
| --- | --- |
| `app/Policies/ReviewReportPolicy.php` | Reuses course review eligibility and checks reporter and admin access. |
| `app/Http/Requests/Review/StoreReviewReportRequest.php` | Authorizes reporting and validates a reason of up to 2,000 characters. |
| `app/Http/Requests/Review/IndexReviewReportRequest.php` | Authorizes queue access and validates filters and pagination. |
| `app/Http/Requests/Review/DecideReviewReportRequest.php` | Validates the admin decision and protects server-managed fields. |
| `app/Http/Resources/Review/ReviewReportResource.php` | Formats reporter receipts and admin details. |
| `app/Http/Controllers/Review/ReviewReportController.php` | Creates reports with the signed-in reporter and pending status. |
| `app/Http/Controllers/Review/ManageReviewReportController.php` | Lists reports, shows details and records final decisions. |
| `app/Http/Controllers/Review/LearnerReviewController.php` | Prevents review deletion during an open report. |
| `routes/api/student.php`, `routes/api/instructor.php`, `routes/api/admin.php` | Wire the endpoints with existing role middleware and scoped review binding. |
| `tests/Feature/Review/ReviewReportTest.php` | Tests reporting rights, validation, duplicate reports, decisions and review retention while pending. |

## Permissions and status

An active verified student with an active or completed, unrevoked enrollment can report a visible review in that published course. An active instructor enrolled as a learner in someone else's published course can use the same learner URL. An approved instructor also has an instructor URL to report visible reviews on courses they own. Authors cannot report their own reviews. Reports and reporter identities are private to admins, apart from the reporter's own creation receipt.

Each reporter can submit one report per review. Different people can report the same review. Admins review individual reports. A pending report moves to `resolved` or `dismissed`, with the deciding admin and decision time filled by the server. Repeating the same decision returns the existing decision. Attempting to change a final decision returns `409`. The decision locks the report row to serialize concurrent admin updates. Review visibility is handled by the [review moderation endpoint](step-5-reviews.md).

Admin responses include the current review content. Pending reports block deletion of the review until admins decide them. Once all reports are final, deleting an otherwise deletable review also removes its reports through the existing database cascade.

## Routes

| Method | URL | Expected success |
| --- | --- | --- |
| POST | `/api/student/courses/{course}/reviews/{review}/reports` | Report as an eligible learner, `201` |
| POST | `/api/instructor/courses/{course}/reviews/{review}/reports` | Report as the approved course owner, `201` |
| GET | `/api/admin/review-reports` | Paginated admin queue, `200` |
| GET | `/api/admin/review-reports/{review_report}` | Admin report detail, `200` |
| PATCH | `/api/admin/review-reports/{review_report}` | Resolve or dismiss, `200` |

## API testing examples

Use `http://localhost:8000` and a [Sanctum session](step-4-authentication.md). Call `GET /sanctum/csrf-cookie` and `POST /login` with cookies enabled. Send `Accept: application/json` and `Origin: http://localhost:5173` on every request. JSON writes also send `Content-Type: application/json` and `X-XSRF-TOKEN` with the URL-decoded CSRF cookie value. Start a fresh session when switching roles.

### Submit a report

As a learner, send `POST /api/student/courses/1/reviews/12/reports`. As the approved course owner, send the same body to `POST /api/instructor/courses/1/reviews/12/reports`.

```json
{"reason":"The review advertises an unrelated service."}
```

Each successful submission returns `201` with a receipt. IDs and timestamps vary.

```json
{
  "data": {
    "id": 9,
    "review_id": 12,
    "reason": "The review advertises an unrelated service.",
    "status": "pending",
    "created_at": "2026-12-17T12:00:00.000000Z"
  }
}
```

### Read the admin queue

`GET /api/admin/review-reports?status=pending&per_page=15&page=1` has no body. Expect `200` with report details under `data[]` plus Laravel `links` and `meta`. The default status is `pending`. Set `status=resolved`, `status=dismissed` or `status=all` to view other reports. The list sorts by report ID ascending and accepts `per_page` from 1 to 100.

`GET /api/admin/review-reports/9` has no body. Expect `200` and one report under `data`, in the same shape as a queue entry.

```json
{
  "data": {
    "id": 9,
    "review_id": 12,
    "reason": "The review advertises an unrelated service.",
    "status": "pending",
    "created_at": "2026-12-17T12:00:00.000000Z",
    "reporter_id": 8,
    "resolved_by": null,
    "resolved_at": null,
    "review": {
      "course_id": 1,
      "rating": 3,
      "comment": "Example review.",
      "is_hidden": false
    }
  }
}
```

### Resolve or dismiss

Send `PATCH /api/admin/review-reports/9` as an admin.

```json
{"status":"resolved"}
```

Expect `200` with the detail structure above, `status=resolved`, `resolved_by` set to the admin's ID and `resolved_at` set to the decision time. To dismiss a separate pending report, send `{"status":"dismissed"}` to its URL. Expect `200` with `status=dismissed` and the same decision metadata.

### Error cases

| HTTP status | Example |
| --- | --- |
| 401 | Request without a login. |
| 403 | Report your own review or a hidden review, report without eligible access, or access the admin queue as a learner or instructor. |
| 404 | Send a review ID belonging to a different course, or request a missing report. |
| 409 | Submit a duplicate report, change a final decision, or delete a review with a pending report. |
| 419 | Send a session write with an invalid or missing CSRF token. |
| 422 | Omit the reason, send a blank reason, try to assign server-managed fields, or set status back to pending. |

## Full code

The following snapshots include the implementation, the updated deletion guard, route wiring and tests.

### `server/app/Policies/ReviewReportPolicy.php`

```php
<?php

namespace App\Policies;

use App\Models\Course;
use App\Models\Review;
use App\Models\User;

class ReviewReportPolicy
{
    public function create(User $user, Course $course, Review $review, bool $asInstructor): bool
    {
        if ($review->is_hidden || $review->student_id === $user->id) {
            return false;
        }

        if ($asInstructor) {
            return $user->role === 'instructor' && $user->can('inspect', [Review::class, $course]);
        }

        return $user->can('create', [Review::class, $course]);
    }

    public function moderate(User $user): bool
    {
        return $user->role === 'admin' && $user->status === 'active';
    }
}
```

### `server/app/Http/Requests/Review/StoreReviewReportRequest.php`

```php
<?php

namespace App\Http\Requests\Review;

use App\Models\ReviewReport;
use Illuminate\Foundation\Http\FormRequest;

class StoreReviewReportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('create', [
            ReviewReport::class,
            $this->route('course'),
            $this->route('review'),
            $this->routeIs('instructor.*'),
        ]);
    }

    public function rules(): array
    {
        return [
            'reason' => ['required', 'string', 'max:2000'],
            'reporter_id' => ['missing'],
            'review_id' => ['missing'],
            'status' => ['missing'],
            'resolved_by' => ['missing'],
            'resolved_at' => ['missing'],
        ];
    }
}
```

### `server/app/Http/Requests/Review/IndexReviewReportRequest.php`

```php
<?php

namespace App\Http\Requests\Review;

use App\Models\ReviewReport;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IndexReviewReportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('moderate', ReviewReport::class);
    }

    public function rules(): array
    {
        return [
            'status' => ['sometimes', 'required', Rule::in(['pending', 'resolved', 'dismissed', 'all'])],
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
        ];
    }
}
```

### `server/app/Http/Requests/Review/DecideReviewReportRequest.php`

```php
<?php

namespace App\Http\Requests\Review;

use App\Models\ReviewReport;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DecideReviewReportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('moderate', ReviewReport::class);
    }

    public function rules(): array
    {
        return [
            'status' => ['required', Rule::in(['resolved', 'dismissed'])],
            'reason' => ['missing'],
            'reporter_id' => ['missing'],
            'review_id' => ['missing'],
            'resolved_by' => ['missing'],
            'resolved_at' => ['missing'],
            'is_hidden' => ['missing'],
        ];
    }
}
```

### `server/app/Http/Resources/Review/ReviewReportResource.php`

```php
<?php

namespace App\Http\Resources\Review;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ReviewReportResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'review_id' => $this->review_id,
            'reason' => $this->reason,
            'status' => $this->status,
            'created_at' => $this->created_at?->toISOString(),
            $this->mergeWhen($request->routeIs('admin.*'), fn () => [
                'reporter_id' => $this->reporter_id,
                'resolved_by' => $this->resolved_by,
                'resolved_at' => $this->resolved_at?->toISOString(),
                'review' => $this->whenLoaded('review', fn () => [
                    'course_id' => $this->review->course_id,
                    'rating' => $this->review->rating,
                    'comment' => $this->review->comment,
                    'is_hidden' => $this->review->is_hidden,
                ]),
            ]),
        ];
    }
}
```

### `server/app/Http/Controllers/Review/ReviewReportController.php`

```php
<?php

namespace App\Http\Controllers\Review;

use App\Http\Controllers\Controller;
use App\Http\Requests\Review\StoreReviewReportRequest;
use App\Http\Resources\Review\ReviewReportResource;
use App\Models\Course;
use App\Models\Review;
use App\Models\ReviewReport;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class ReviewReportController extends Controller
{
    public function store(StoreReviewReportRequest $request, Course $course, Review $review): JsonResponse
    {
        try {
            $report = DB::transaction(function () use ($request, $course, $review): ReviewReport {
                $course = Course::query()->lockForUpdate()->findOrFail($course->id);
                $review = $course->reviews()->lockForUpdate()->findOrFail($review->id);

                Gate::authorize('create', [ReviewReport::class, $course, $review, $request->routeIs('instructor.*')]);

                return $review->reports()->create([
                    'reporter_id' => $request->user()->id,
                    'reason' => $request->validated('reason'),
                    'status' => 'pending',
                ]);
            });
        } catch (UniqueConstraintViolationException) {
            abort(409, 'You already reported this review.');
        }

        return (new ReviewReportResource($report))->response()->setStatusCode(201);
    }
}
```

### `server/app/Http/Controllers/Review/ManageReviewReportController.php`

```php
<?php

namespace App\Http\Controllers\Review;

use App\Http\Controllers\Controller;
use App\Http\Requests\Review\DecideReviewReportRequest;
use App\Http\Requests\Review\IndexReviewReportRequest;
use App\Http\Resources\Review\ReviewReportResource;
use App\Models\ReviewReport;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class ManageReviewReportController extends Controller
{
    public function index(IndexReviewReportRequest $request): AnonymousResourceCollection
    {
        $status = $request->validated('status', 'pending');
        $reports = ReviewReport::query()->with('review')->orderBy('id');

        if ($status !== 'all') {
            $reports->where('status', $status);
        }

        return ReviewReportResource::collection(
            $reports->paginate($request->integer('per_page', 15))->withQueryString()
        );
    }

    public function show(ReviewReport $reviewReport): ReviewReportResource
    {
        Gate::authorize('moderate', ReviewReport::class);

        return new ReviewReportResource($reviewReport->load('review'));
    }

    public function update(DecideReviewReportRequest $request, ReviewReport $reviewReport): ReviewReportResource
    {
        $report = DB::transaction(function () use ($request, $reviewReport): ReviewReport {
            $report = ReviewReport::query()->lockForUpdate()->findOrFail($reviewReport->id);
            $status = $request->validated('status');

            if ($report->status !== 'pending') {
                abort_if($report->status !== $status, 409, 'This report already has a final decision.');

                return $report->load('review');
            }

            $report->update([
                'status' => $status,
                'resolved_by' => $request->user()->id,
                'resolved_at' => now(),
            ]);

            return $report->load('review');
        });

        return new ReviewReportResource($report);
    }
}
```

### `server/app/Http/Controllers/Review/LearnerReviewController.php`

```php
<?php

namespace App\Http\Controllers\Review;

use App\Http\Controllers\Controller;
use App\Http\Requests\Review\IndexReviewRequest;
use App\Http\Requests\Review\SaveReviewRequest;
use App\Http\Resources\Review\ReviewResource;
use App\Models\Course;
use App\Models\Review;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class LearnerReviewController extends Controller
{
    public function index(IndexReviewRequest $request, Course $course): AnonymousResourceCollection
    {
        $reviews = $course->reviews()
            ->where(fn ($query) => $query->where('is_hidden', false)
                ->orWhere('student_id', $request->user()->id))
            ->orderByDesc('id')
            ->paginate($request->integer('per_page', 15))
            ->withQueryString();

        return ReviewResource::collection($reviews);
    }

    public function store(SaveReviewRequest $request, Course $course): JsonResponse
    {
        try {
            $review = DB::transaction(function () use ($request, $course): Review {
                $course = Course::query()->lockForUpdate()->findOrFail($course->id);
                Gate::authorize('create', [Review::class, $course]);

                return $course->reviews()->create([
                    ...$request->validated(),
                    'student_id' => $request->user()->id,
                    'is_hidden' => false,
                ]);
            });
        } catch (UniqueConstraintViolationException) {
            abort(409, 'You already reviewed this course.');
        }

        return (new ReviewResource($review))->response()
            ->setStatusCode(201)
            ->header('Location', route('student.courses.reviews.show', [$course, $review]));
    }

    public function show(Course $course, Review $review): ReviewResource
    {
        Gate::authorize('view', [$review, $course]);

        return new ReviewResource($review);
    }

    public function update(SaveReviewRequest $request, Course $course, Review $review): ReviewResource
    {
        $review = DB::transaction(function () use ($request, $course, $review): Review {
            $course = Course::query()->lockForUpdate()->findOrFail($course->id);
            $review = $course->reviews()->lockForUpdate()->findOrFail($review->id);
            Gate::authorize('update', [$review, $course]);

            $data = $request->validated();
            if ($request->isMethod('PUT')) {
                $data += ['comment' => null];
            }
            $review->update($data);

            return $review;
        });

        return new ReviewResource($review);
    }

    public function destroy(Course $course, Review $review): Response
    {
        DB::transaction(function () use ($course, $review): void {
            $course = Course::query()->lockForUpdate()->findOrFail($course->id);
            $review = $course->reviews()->lockForUpdate()->findOrFail($review->id);
            Gate::authorize('delete', [$review, $course]);
            abort_if($review->is_hidden, 409, 'An admin must restore this review before you can delete it.');
            abort_if(
                $review->reports()->where('status', 'pending')->exists(),
                409,
                'An admin must decide all pending reports before you can delete this review.'
            );
            $review->delete();
        });

        return response()->noContent();
    }
}
```

### `server/routes/api/student.php`

```php
<?php

use App\Http\Controllers\Submission\SubmissionController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Enrollment\EnrollmentController;
use App\Http\Controllers\Progress\LessonProgressController;
use App\Http\Controllers\Review\LearnerReviewController;
use App\Http\Controllers\Review\ReviewReportController;

Route::prefix('student')->name('student.')->group(function () {
    Route::apiResource('courses.reviews.reports', ReviewReportController::class)->only('store')->scoped();
    Route::apiResource('courses.reviews', LearnerReviewController::class)->scoped();
    Route::get('courses/{course}/progress', [LessonProgressController::class, 'mine'])->name('courses.progress.index');
    Route::get('courses/{course}/lessons/{lesson}/progress', [LessonProgressController::class, 'show'])
        ->scopeBindings()->name('courses.lessons.progress.show');
    Route::put('courses/{course}/lessons/{lesson}/progress', [LessonProgressController::class, 'update'])
        ->scopeBindings()->name('courses.lessons.progress.update');
    Route::get('enrollments', [EnrollmentController::class, 'mine'])->name('enrollments.index');
    Route::get('enrollments/{enrollment}', [EnrollmentController::class, 'showMine'])->name('enrollments.show');
    Route::post('courses/{course}/enrollments', [EnrollmentController::class, 'store'])->name('courses.enrollments.store');
    Route::apiResource('courses.lessons.tasks.submissions', SubmissionController::class)
        ->only(['index', 'store', 'show'])->scoped();
});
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
use App\Http\Controllers\Review\ManageReviewController;
use App\Http\Controllers\Review\ReviewReportController;

Route::prefix('instructor')->name('instructor.')->can('teach', Course::class)->group(function () {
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

### `server/routes/api/admin.php`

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
use App\Http\Controllers\Progress\LessonProgressController;
use App\Http\Controllers\Review\ManageReviewController;
use App\Http\Controllers\Review\ManageReviewReportController;

Route::prefix('admin')->name('admin.')->middleware('admin')->group(function () {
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

### `server/tests/Feature/Review/ReviewReportTest.php`

```php
<?php

namespace Tests\Feature\Review;

use App\Models\Category;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ReviewReportTest extends TestCase
{
    use RefreshDatabase;

    public function test_eligible_learner_and_course_owner_can_report_once_each(): void
    {
        [$course, $author, $owner, $learner] = $this->scenario();
        $review = $course->reviews()->create(['student_id' => $author->id, 'rating' => 3]);
        $path = "courses/{$course->id}/reviews/{$review->id}/reports";
        $url = "/api/student/$path";
        $payload = ['reason' => 'The review contains unrelated promotional text.'];

        $this->postJson($url, $payload)->assertUnauthorized();
        $this->signInAs($author)->postJson($url, $payload)->assertForbidden();
        $this->signInAs(User::factory()->create())->postJson($url, $payload)->assertForbidden();
        $this->signInAs($learner)->postJson($url, ['reason' => ' ', 'reporter_id' => null, 'status' => 'resolved'])
            ->assertUnprocessable()->assertJsonValidationErrors(['reason', 'reporter_id', 'status']);

        $this->postJson($url, $payload)->assertCreated()
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.review_id', $review->id)
            ->assertJsonMissingPath('data.reporter_id')
            ->assertJsonMissingPath('data.resolved_by');
        $this->postJson($url, $payload)->assertConflict();
        $this->getJson('/api/admin/review-reports')->assertForbidden();

        $this->signInAs($owner)->postJson("/api/instructor/$path", $payload)->assertCreated();
        $this->assertDatabaseHas('review_reports', ['review_id' => $review->id, 'reporter_id' => $owner->id]);
        $this->assertDatabaseCount('review_reports', 2);
    }

    public function test_hidden_reviews_cross_course_ids_and_other_instructors_are_rejected(): void
    {
        [$course, $author, $owner, $learner] = $this->scenario();
        $review = $course->reviews()->create(['student_id' => $author->id, 'rating' => 3, 'is_hidden' => true]);
        $payload = ['reason' => 'Promotional text'];
        $path = "courses/{$course->id}/reviews/{$review->id}/reports";

        $this->signInAs($learner)->postJson("/api/student/$path", $payload)->assertForbidden();
        $this->signInAs($owner)->postJson("/api/instructor/$path", $payload)->assertForbidden();

        $review->update(['is_hidden' => false]);
        $outsider = User::factory()->create(['role' => 'instructor']);
        $outsider->instructorProfile()->create(['approval_status' => 'approved']);
        $this->signInAs($outsider)->postJson("/api/instructor/$path", $payload)->assertForbidden();

        $other = $owner->courses()->create([
            'category_id' => $course->category_id,
            'title' => 'Other',
            'slug' => 'other',
            'description' => 'Other',
            'status' => 'published',
        ]);
        $this->signInAs($learner)
            ->postJson("/api/student/courses/{$other->id}/reviews/{$review->id}/reports", $payload)->assertNotFound();
        $this->assertDatabaseCount('review_reports', 0);
    }

    public function test_admin_can_review_and_finalize_reports_without_changing_review_visibility(): void
    {
        [$course, $author, $owner, $learner] = $this->scenario();
        $review = $course->reviews()->create(['student_id' => $author->id, 'rating' => 3, 'comment' => 'Example']);
        $first = $review->reports()->create(['reporter_id' => $learner->id, 'reason' => 'Spam', 'status' => 'pending']);
        $second = $review->reports()->create(['reporter_id' => $owner->id, 'reason' => 'Other', 'status' => 'pending']);
        $base = '/api/admin/review-reports';
        $url = "$base/{$first->id}";

        $this->signInAs($owner)->patchJson($url, ['status' => 'resolved'])->assertForbidden();
        $admin = User::factory()->create(['role' => 'admin']);
        $this->signInAs($admin)->getJson("$base?per_page=1")->assertOk()
            ->assertJsonCount(1, 'data')->assertJsonPath('meta.total', 2);
        $this->getJson($url)->assertOk()->assertJsonPath('data.reporter_id', $learner->id)
            ->assertJsonPath('data.review.comment', 'Example')->assertJsonPath('data.review.course_id', $course->id)
            ->assertJsonPath('data.resolved_at', null);
        $this->getJson("$base?status=invalid")->assertUnprocessable()->assertJsonValidationErrors('status');
        $this->patchJson($url, ['status' => 'pending', 'resolved_by' => $owner->id, 'is_hidden' => true])
            ->assertUnprocessable()->assertJsonValidationErrors(['status', 'resolved_by', 'is_hidden']);

        $response = $this->patchJson($url, ['status' => 'resolved'])->assertOk()
            ->assertJsonPath('data.status', 'resolved')->assertJsonPath('data.resolved_by', $admin->id);
        $this->assertNotNull($response->json('data.resolved_at'));
        $this->travel(1)->hours();
        $this->signInAs(User::factory()->create(['role' => 'admin']))
            ->patchJson($url, ['status' => 'resolved'])->assertOk()
            ->assertJsonPath('data.resolved_at', $response->json('data.resolved_at'))
            ->assertJsonPath('data.resolved_by', $admin->id);
        $this->patchJson($url, ['status' => 'dismissed'])->assertConflict();
        $this->patchJson("$base/{$second->id}", ['status' => 'dismissed'])->assertOk()
            ->assertJsonPath('data.status', 'dismissed');
        $this->getJson($base)->assertOk()->assertJsonCount(0, 'data');
        $this->getJson("$base?status=resolved")->assertOk()->assertJsonCount(1, 'data');
        $this->getJson("$base?status=all")->assertOk()->assertJsonCount(2, 'data');
        $this->assertFalse($review->fresh()->is_hidden);
    }

    public function test_pending_report_prevents_review_deletion_until_admin_decides(): void
    {
        [$course, $author, , $learner] = $this->scenario();
        $review = $course->reviews()->create(['student_id' => $author->id, 'rating' => 3]);
        $report = $review->reports()->create(['reporter_id' => $learner->id, 'reason' => 'Spam', 'status' => 'pending']);
        $url = "/api/student/courses/{$course->id}/reviews/{$review->id}";

        $this->signInAs($author)->deleteJson($url)->assertConflict();
        $this->assertDatabaseHas('review_reports', ['id' => $report->id, 'status' => 'pending']);
        $this->signInAs(User::factory()->create(['role' => 'admin']))
            ->patchJson("/api/admin/review-reports/{$report->id}", ['status' => 'dismissed'])->assertOk();
        $this->signInAs($author)->deleteJson($url)->assertNoContent();
        $this->assertDatabaseMissing('review_reports', ['id' => $report->id]);
    }

    private function signInAs(User $user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->actingAs($user, 'web');
    }

    private function scenario(): array
    {
        $owner = User::factory()->create(['role' => 'instructor']);
        $owner->instructorProfile()->create(['approval_status' => 'approved']);
        $category = Category::create(['name' => 'Development', 'slug' => 'development']);
        $course = $owner->courses()->create([
            'category_id' => $category->id,
            'title' => 'Laravel',
            'slug' => 'laravel',
            'description' => 'Learn Laravel',
            'status' => 'published',
        ]);
        $author = User::factory()->create();
        $learner = User::factory()->create();
        $course->enrollments()->create(['student_id' => $author->id]);
        $course->enrollments()->create(['student_id' => $learner->id]);

        return [$course, $author, $owner, $learner];
    }
}
```
