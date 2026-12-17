# Course reviews API

The API uses the existing `Review` model, `Course::reviews()` relationship, and unique database key on `student_id` and `course_id`.

## Artisan commands

The scaffold files already exist. From `server`, use the final two commands to inspect the routes and run the focused tests.

```powershell
rtk proxy php artisan make:policy ReviewPolicy --model=Review
rtk proxy php artisan make:controller Review/LearnerReviewController --api
rtk proxy php artisan make:controller Review/ManageReviewController
rtk proxy php artisan make:request Review/IndexReviewRequest
rtk proxy php artisan make:request Review/SaveReviewRequest
rtk proxy php artisan make:request Review/ModerateReviewRequest
rtk proxy php artisan make:resource Review/ReviewResource
rtk proxy php artisan make:test Review/CourseReviewTest
rtk proxy php artisan route:list --path=reviews
rtk proxy php artisan test --filter=CourseReviewTest
```

Use the PHP executable configured for this checkout. The installed dependencies on this machine were verified with Wamp PHP 8.4.15.

## Files and authorization

| File under `server` | Purpose |
| --- | --- |
| `app/Policies/ReviewPolicy.php` | Checks publication, enrollment, review ownership, and staff access. |
| `app/Http/Requests/Review/IndexReviewRequest.php` | Authorizes listings and validates pagination. |
| `app/Http/Requests/Review/SaveReviewRequest.php` | Validates a rating from 1 to 5 and an optional comment of up to 2,000 characters. |
| `app/Http/Requests/Review/ModerateReviewRequest.php` | Authorizes admin visibility changes and validates the boolean flag. |
| `app/Http/Resources/Review/ReviewResource.php` | Formats JSON and includes `is_mine` for React. Reviewer IDs and emails are omitted. |
| `app/Http/Controllers/Review/LearnerReviewController.php` | Lists visible reviews plus the caller's own review and handles learner CRUD. |
| `app/Http/Controllers/Review/ManageReviewController.php` | Lists reviews for staff and updates visibility for admins. |
| `routes/api/student.php`, `routes/api/instructor.php`, `routes/api/admin.php` | Register the role-specific routes. |
| `tests/Feature/Review/CourseReviewTest.php` | Exercises CRUD, validation, visibility, permission boundaries and scoped binding. |

Active verified students and active instructors can read reviews of published courses through the learner routes. Creating, editing or deleting a review requires an active or completed, unrevoked enrollment. Authors can only write their own review. Instructors taking another instructor's course follow the same rules. The unique database key makes duplicate submissions return `409`, including concurrent requests.

Approved instructors can list visible reviews of courses they own. Admins can list all reviews, including hidden ones, and set visibility. A hidden review remains visible to its author and admins. The author can edit it while hidden. Deleting it returns `409` until an admin restores it, which prevents recreating a visible copy to bypass moderation. Deleting a visible review removes its database row. Under the existing foreign key, any attached reports are deleted with it. Report submission and resolution are separate features.

The later [review reports API](step-5-review-reports.md) also blocks deletion while a report is pending.

## Routes

In the table, `/api/student/courses/{course}/reviews` is the learner base URL. Lists return newest reviews first with Laravel pagination. Use `page` of at least 1 and `per_page` from 1 to 100, default 15.

| Method | URL | Success |
| --- | --- | --- |
| GET | `/api/student/courses/{course}/reviews` | Paginated learner list, `200` |
| POST | `/api/student/courses/{course}/reviews` | Create own review, `201` |
| GET | `/api/student/courses/{course}/reviews/{review}` | Read one review, `200` |
| PATCH | `/api/student/courses/{course}/reviews/{review}` | Change supplied fields, `200` |
| PUT | `/api/student/courses/{course}/reviews/{review}` | Replace own rating and comment, `200` |
| DELETE | `/api/student/courses/{course}/reviews/{review}` | Delete own visible review, `204` |
| GET | `/api/instructor/courses/{course}/reviews` | Visible reviews of an owned course, `200` |
| GET | `/api/admin/courses/{course}/reviews` | All reviews for the course, `200` |
| PATCH | `/api/admin/courses/{course}/reviews/{review}/visibility` | Hide or restore a review, `200` |

## API testing examples

Use `http://localhost:8000` and a published course with an enrolled, verified student. Set up a [Sanctum session](step-4-authentication.md) by calling `GET /sanctum/csrf-cookie` and `POST /login` with cookies enabled. Send `Accept: application/json` and `Origin: http://localhost:5173` with each request. For JSON bodies send `Content-Type: application/json`. For writes send `X-XSRF-TOKEN` with the URL-decoded CSRF cookie, including on DELETE. Log out and start a fresh authenticated session when switching roles.

### Create a review

`POST /api/student/courses/1/reviews`

```json
{"rating":5,"comment":"Clear explanations and useful examples."}
```

Expect `201`, a `Location` header pointing to `/api/student/courses/1/reviews/12`, and a response like this. IDs and timestamps vary.

```json
{
  "data": {
    "id": 12,
    "course_id": 1,
    "rating": 5,
    "comment": "Clear explanations and useful examples.",
    "is_hidden": false,
    "is_mine": true,
    "created_at": "2026-12-17T12:00:00.000000Z",
    "updated_at": "2026-12-17T12:00:00.000000Z"
  }
}
```

### Read and edit

`GET /api/student/courses/1/reviews/12` has no body and returns `200` with the same resource. `GET /api/student/courses/1/reviews?per_page=15&page=1` has no body and returns `200` with an array of those resources under `data`, plus `links` and `meta`.

`PATCH /api/student/courses/1/reviews/12`

```json
{"comment":"The lesson examples were easy to follow."}
```

Expect `200` with the updated comment and the existing rating. To clear the comment, send `{"comment":null}`. A `PUT` to the same URL with `{"rating":4}` returns `200` with rating 4 and a null comment. `PUT` requires a rating.

### List reviews as staff and moderate

As the course owner, `GET /api/instructor/courses/1/reviews` returns `200` with visible reviews under `data` plus pagination. As an admin, `GET /api/admin/courses/1/reviews` returns the same structure and includes hidden reviews. Both requests have no body.

As an admin, `PATCH /api/admin/courses/1/reviews/12/visibility`

```json
{"is_hidden":true}
```

Expect `200` with `data.is_hidden=true`. The review disappears from instructor and other learners' lists. Send `{"is_hidden":false}` to the same route to restore it. The response then has `data.is_hidden=false`.

### Delete a review

As the author, `DELETE /api/student/courses/1/reviews/12` has no body. Expect `204` with an empty body for a visible review.

### Check error cases

| Status | Example |
| --- | --- |
| 401 | Send a request without an authenticated session. |
| 403 | Try writing without an eligible enrollment, editing another learner's review, or hiding a review as an instructor. |
| 404 | Request a review using a different course ID. |
| 409 | POST a second review for the course or try to delete a hidden review. |
| 419 | Send a session write without its valid CSRF token. |
| 422 | Send rating 6, a comment over 2,000 characters, or learner input with `student_id`, `course_id`, or `is_hidden`. Laravel returns field errors under `errors`. |

## Full code

These snapshots include the feature files, route wiring and focused tests.

### `server/app/Policies/ReviewPolicy.php`

```php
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
        return $this->viewAny($user, $course)
            && $course->instructor_id !== $user->id
            && $course->enrollments()->where('student_id', $user->id)
                ->whereIn('status', ['active', 'completed'])->whereNull('revoked_at')->exists();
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
        return $this->update($user, $review, $course);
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
```

### `server/app/Http/Requests/Review/IndexReviewRequest.php`

```php
<?php

namespace App\Http\Requests\Review;

use App\Models\Review;
use Illuminate\Foundation\Http\FormRequest;

class IndexReviewRequest extends FormRequest
{
    public function authorize(): bool
    {
        $ability = $this->routeIs('student.*') ? 'viewAny' : 'inspect';

        return $this->user()->can($ability, [Review::class, $this->route('course')]);
    }

    public function rules(): array
    {
        return [
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
        ];
    }
}
```

### `server/app/Http/Requests/Review/SaveReviewRequest.php`

```php
<?php

namespace App\Http\Requests\Review;

use App\Models\Review;
use Illuminate\Foundation\Http\FormRequest;

class SaveReviewRequest extends FormRequest
{
    public function authorize(): bool
    {
        $course = $this->route('course');
        $review = $this->route('review');

        return $review
            ? $this->user()->can('update', [$review, $course])
            : $this->user()->can('create', [Review::class, $course]);
    }

    public function rules(): array
    {
        $ratingRules = ['required', 'integer', 'between:1,5'];
        if ($this->isMethod('PATCH')) {
            array_unshift($ratingRules, 'sometimes');
        }

        return [
            'rating' => $ratingRules,
            'comment' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'student_id' => ['missing'],
            'course_id' => ['missing'],
            'is_hidden' => ['missing'],
        ];
    }
}
```

### `server/app/Http/Requests/Review/ModerateReviewRequest.php`

```php
<?php

namespace App\Http\Requests\Review;

use App\Models\Review;
use Illuminate\Foundation\Http\FormRequest;

class ModerateReviewRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('moderate', [Review::class, $this->route('course')]);
    }

    public function rules(): array
    {
        return [
            'is_hidden' => ['required', 'boolean'],
            'rating' => ['missing'],
            'comment' => ['missing'],
            'student_id' => ['missing'],
            'course_id' => ['missing'],
        ];
    }
}
```

### `server/app/Http/Resources/Review/ReviewResource.php`

```php
<?php

namespace App\Http\Resources\Review;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ReviewResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'course_id' => $this->course_id,
            'rating' => $this->rating,
            'comment' => $this->comment,
            'is_hidden' => $this->is_hidden,
            'is_mine' => $this->student_id === $request->user()->id,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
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
            $review->delete();
        });

        return response()->noContent();
    }
}
```

### `server/app/Http/Controllers/Review/ManageReviewController.php`

```php
<?php

namespace App\Http\Controllers\Review;

use App\Http\Controllers\Controller;
use App\Http\Requests\Review\IndexReviewRequest;
use App\Http\Requests\Review\ModerateReviewRequest;
use App\Http\Resources\Review\ReviewResource;
use App\Models\Course;
use App\Models\Review;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

class ManageReviewController extends Controller
{
    public function index(IndexReviewRequest $request, Course $course): AnonymousResourceCollection
    {
        $reviews = $course->reviews();
        if ($request->routeIs('instructor.*')) {
            $reviews->where('is_hidden', false);
        }

        return ReviewResource::collection($reviews->orderByDesc('id')
            ->paginate($request->integer('per_page', 15))
            ->withQueryString());
    }

    public function moderate(ModerateReviewRequest $request, Course $course, Review $review): ReviewResource
    {
        $review = DB::transaction(function () use ($course, $review, $request): Review {
            $course = Course::query()->lockForUpdate()->findOrFail($course->id);
            $review = $course->reviews()->lockForUpdate()->findOrFail($review->id);
            $review->update(['is_hidden' => $request->boolean('is_hidden')]);

            return $review;
        });

        return new ReviewResource($review);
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

Route::prefix('student')->name('student.')->group(function () {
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

Route::prefix('instructor')->name('instructor.')->can('teach', Course::class)->group(function () {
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

Route::prefix('admin')->name('admin.')->middleware('admin')->group(function () {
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

### `server/tests/Feature/Review/CourseReviewTest.php`

```php
<?php

namespace Tests\Feature\Review;

use App\Models\Category;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CourseReviewTest extends TestCase
{
    use RefreshDatabase;

    public function test_enrolled_student_can_create_read_update_and_delete_one_review(): void
    {
        [$course, , $student] = $this->scenario();
        $url = "/api/student/courses/{$course->id}/reviews";

        $this->actingAs($student, 'web')->postJson($url, ['rating' => 5])
            ->assertCreated()
            ->assertJsonPath('data.is_mine', true)
            ->assertJsonPath('data.is_hidden', false)
            ->assertJsonPath('data.comment', null)
            ->assertJsonMissingPath('data.student_id');

        $review = $course->reviews()->sole();
        $item = "$url/{$review->id}";
        $this->postJson($url, ['rating' => 2])->assertConflict();
        $this->getJson($item)->assertOk()->assertJsonPath('data.rating', 5);
        $this->patchJson($item, ['comment' => 'Clear explanations.'])->assertOk()
            ->assertJsonPath('data.rating', 5)->assertJsonPath('data.comment', 'Clear explanations.');
        $this->putJson($item, ['rating' => 3])->assertOk()
            ->assertJsonPath('data.rating', 3)->assertJsonPath('data.comment', null);
        $this->deleteJson($item)->assertNoContent();
        $this->assertDatabaseCount('reviews', 0);
    }

    public function test_review_eligibility_ownership_and_validation_are_enforced(): void
    {
        [$course, $owner, $student] = $this->scenario();
        $url = "/api/student/courses/{$course->id}/reviews";
        $this->postJson($url, ['rating' => 5])->assertUnauthorized();
        $this->as(User::factory()->unverified()->create())->postJson($url, ['rating' => 5])->assertForbidden();
        $this->as(User::factory()->create())->postJson($url, ['rating' => 5])->assertForbidden();
        $this->as($owner)->postJson($url, ['rating' => 5])->assertForbidden();

        $this->as($student)->postJson($url, [
            'rating' => 6,
            'comment' => str_repeat('x', 2001),
            'is_hidden' => false,
            'student_id' => null,
            'course_id' => $course->id,
        ])->assertUnprocessable()->assertJsonValidationErrors(['rating', 'comment', 'is_hidden', 'student_id', 'course_id']);
        $this->getJson("$url?per_page=101")->assertUnprocessable()->assertJsonValidationErrors('per_page');

        $review = $course->reviews()->create(['student_id' => $student->id, 'rating' => 5]);
        $item = "$url/{$review->id}";
        $other = User::factory()->create();
        $course->enrollments()->create(['student_id' => $other->id]);
        $this->as($other)->patchJson($item, ['rating' => 1])->assertForbidden();
        $this->deleteJson($item)->assertForbidden();

        $course->enrollments()->where('student_id', $student->id)
            ->update(['status' => 'revoked', 'revoked_at' => now()]);
        $this->as($student)->patchJson($item, ['rating' => 1])->assertForbidden();
        $course->update(['status' => 'draft']);
        $this->getJson($url)->assertForbidden();
        $this->assertSame(5, $review->fresh()->rating);
    }

    public function test_only_admin_can_hide_and_restore_a_review_and_visibility_is_enforced(): void
    {
        [$course, $owner, $student] = $this->scenario();
        $review = $course->reviews()->create(['student_id' => $student->id, 'rating' => 5]);
        $learnerUrl = "/api/student/courses/{$course->id}/reviews";
        $instructorUrl = "/api/instructor/courses/{$course->id}/reviews";
        $adminUrl = "/api/admin/courses/{$course->id}/reviews";
        $visibility = "$adminUrl/{$review->id}/visibility";

        $this->as($owner)->getJson($instructorUrl)->assertOk()->assertJsonCount(1, 'data');
        $this->patchJson($visibility, ['is_hidden' => true])->assertForbidden();
        $outsider = User::factory()->create(['role' => 'instructor']);
        $outsider->instructorProfile()->create(['approval_status' => 'approved']);
        $this->as($outsider)->getJson($instructorUrl)->assertForbidden();

        $admin = User::factory()->create(['role' => 'admin']);
        $this->as($admin)->patchJson($visibility, ['is_hidden' => true, 'rating' => 1])
            ->assertUnprocessable()->assertJsonValidationErrors('rating');
        $this->patchJson($visibility, ['is_hidden' => true])->assertOk()
            ->assertJsonPath('data.is_hidden', true)->assertJsonPath('data.rating', 5);
        $this->getJson($adminUrl)->assertOk()->assertJsonPath('data.0.is_hidden', true);

        $this->as($owner)->getJson($instructorUrl)->assertOk()->assertJsonCount(0, 'data');
        $spectator = User::factory()->create();
        $this->as($spectator)->getJson($learnerUrl)->assertOk()->assertJsonCount(0, 'data');
        $this->getJson("$learnerUrl/{$review->id}")->assertForbidden();
        $this->as($student)->getJson($learnerUrl)->assertOk()->assertJsonPath('data.0.is_hidden', true);
        $this->deleteJson("$learnerUrl/{$review->id}")->assertConflict();
        $this->patchJson("$learnerUrl/{$review->id}", ['rating' => 4])->assertOk()
            ->assertJsonPath('data.is_hidden', true);

        $this->as($admin)->patchJson($visibility, ['is_hidden' => false])->assertOk()
            ->assertJsonPath('data.is_hidden', false);
        $this->as($spectator)->getJson($learnerUrl)->assertOk()->assertJsonPath('data.0.rating', 4);
    }

    public function test_nested_bindings_reject_cross_course_reviews_and_instructor_can_review_as_learner(): void
    {
        [$course, $owner, $student] = $this->scenario();
        $review = $course->reviews()->create(['student_id' => $student->id, 'rating' => 5]);
        $other = $owner->courses()->create([
            'category_id' => $course->category_id,
            'title' => 'Other Course',
            'slug' => 'other-course',
            'description' => 'Other',
            'status' => 'published',
        ]);
        $path = "courses/{$other->id}/reviews/{$review->id}";
        $this->as($student)->getJson("/api/student/$path")->assertNotFound();
        $this->patchJson("/api/student/$path", ['rating' => 1])->assertNotFound();
        $this->deleteJson("/api/student/$path")->assertNotFound();
        $this->as(User::factory()->create(['role' => 'admin']))
            ->patchJson("/api/admin/$path/visibility", ['is_hidden' => true])->assertNotFound();

        $learner = User::factory()->create(['role' => 'instructor']);
        $course->enrollments()->create(['student_id' => $learner->id, 'status' => 'completed', 'completed_at' => now()]);
        $this->as($learner)->postJson("/api/student/courses/{$course->id}/reviews", ['rating' => 4])->assertCreated();
    }

    private function as(User $user): static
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
        $student = User::factory()->create();
        $course->enrollments()->create(['student_id' => $student->id]);

        return [$course, $owner, $student];
    }
}
```
