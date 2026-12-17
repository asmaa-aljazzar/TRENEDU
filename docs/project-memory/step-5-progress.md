# Lesson progress API

This step adds learner-reported lesson completion to the existing `lesson_progress` table. No migration, model, factory or seeder is needed. Lesson progress belongs to an enrollment and a lesson; the existing model and schema already supply those relationships and the unique enrollment/lesson pair.

## Artisan commands and files

From `server` with PHP 8.4.1+ and required extensions, these are the scaffolding commands for the implemented files:

```powershell
php artisan make:controller Progress/LessonProgressController
php artisan make:request Progress/IndexProgressRequest
php artisan make:request Progress/UpdateProgressRequest
php artisan make:resource Progress/LessonProgressResource
php artisan make:policy LessonProgressPolicy --model=LessonProgress
php artisan make:test Progress/LessonProgressTest
php artisan route:list --path=progress
php artisan test --filter=LessonProgressTest
```

| File relative to `server` | Purpose |
| --- | --- |
| `app/Policies/LessonProgressPolicy.php` | Learner access and manager read access. |
| `app/Http/Requests/Progress/IndexProgressRequest.php` | Authorizes listing and validates pagination. |
| `app/Http/Requests/Progress/UpdateProgressRequest.php` | Authorizes completion updates and rejects client-controlled IDs or timestamps. |
| `app/Http/Resources/Progress/LessonProgressResource.php` | Consistent progress JSON. |
| `app/Http/Controllers/Progress/LessonProgressController.php` | Shows, updates and summarizes progress. |
| `routes/api/student.php` | Learner reads and writes. |
| `routes/api/instructor.php` | Course owner read access. |
| `routes/api/admin.php` | Admin read access. |
| `tests/Feature/Progress/LessonProgressTest.php` | Integration and authorization checks. |

## Rules

An active, verified student may track a published, nondeleted course with an active or completed, unrevoked enrollment. An active instructor may do the same as a learner in another instructor's course. The course owner cannot enroll as a learner. Student email verification and active-account middleware are inherited from the API route group.

Progress is self-reported. `is_completed=true` records the current server time, retaining the original completion time on repeated requests. `false` clears that time. A first update creates a row (`201`); later updates return `200`. A read of an unrecorded lesson returns an incomplete resource with `id=null` without inserting a row. The server selects the caller's enrollment and the nested lesson; clients cannot set IDs or `completed_at`. Marking lessons complete does not set enrollment status to `completed`; that remains the existing admin action. No video-watching or task-grade prerequisite is enforced here.

Lists contain recorded progress rows only, ordered by lesson ID, with Laravel pagination (default 15, `per_page` 1–100). Missing rows count as incomplete. The summary counts live lessons in the course and completed rows for those lessons. For a course with no lessons the percentage is 0. Soft-deleted lesson progress remains stored for history but is excluded from the list and summary. A deleted lesson cannot be addressed through the learner URL.

Approved course owners and admins can read an enrollment's progress and summary. Their progress endpoints are read-only. The instructor must own the course. Manager URLs scope the enrollment to its course, so a mismatched pair returns `404`.

## Routes

| Method | URL | Success |
| --- | --- | --- |
| GET | `/api/student/courses/{course}/progress` | Own recorded progress and summary, `200` |
| GET | `/api/student/courses/{course}/lessons/{lesson}/progress` | Own lesson progress, `200` |
| PUT | `/api/student/courses/{course}/lessons/{lesson}/progress` | Create `201` or update `200` |
| GET | `/api/instructor/courses/{course}/enrollments/{enrollment}/progress` | Owned course learner progress, `200` |
| GET | `/api/admin/courses/{course}/enrollments/{enrollment}/progress` | Learner progress, `200` |

## API testing

The examples use `http://localhost:8000`, a published course `1`, its lesson `2`, and an enrollment `8`. IDs and timestamps vary. Obtain `/sanctum/csrf-cookie`, log in with the [authentication API](step-4-authentication.md), and retain session cookies. Send `Accept: application/json` and `Origin: http://localhost:5173` on every request. For JSON writes also send `Content-Type: application/json` and `X-XSRF-TOKEN` with the URL-decoded `XSRF-TOKEN` cookie value. The [Postman collection](../../server/tests/Postman/TRENEDU-progress.postman_collection.json) provides these calls; set the credentials and IDs locally. The collection has not been run with Postman CLI.

### Read one lesson

`GET /api/student/courses/1/lessons/2/progress` has no body. Before any update, expect `200`:

```json
{"data":{"id":null,"enrollment_id":8,"lesson_id":2,"is_completed":false,"completed_at":null,"created_at":null,"updated_at":null}}
```

This request creates no database row.

### Mark complete or incomplete

`PUT /api/student/courses/1/lessons/2/progress`

```json
{"is_completed":true}
```

Expect `201` for the first write, a `Location` header pointing to the learner show URL, and a body like:

```json
{"data":{"id":12,"enrollment_id":8,"lesson_id":2,"is_completed":true,"completed_at":"2026-12-17T12:00:00.000000Z","created_at":"2026-12-17T12:00:00.000000Z","updated_at":"2026-12-17T12:00:00.000000Z"}}
```

Repeat the same request for `200` with the same `completed_at`. To clear completion, send `{"is_completed":false}` to the same URL. Expect `200`, `is_completed=false`, `completed_at=null`; the progress row and enrollment remain. An instructor enrolled in someone else's course uses this same learner URL.

### List progress and summary

`GET /api/student/courses/1/progress?per_page=15&page=1` has no body. Expect `200`; `data` contains recorded rows only, while `links` and `meta` contain Laravel pagination. With two live lessons and one completed row:

```json
{"data":[{"id":12,"enrollment_id":8,"lesson_id":2,"is_completed":true,"completed_at":"2026-12-17T12:00:00.000000Z","created_at":"2026-12-17T12:00:00.000000Z","updated_at":"2026-12-17T12:00:00.000000Z"}],"summary":{"enrollment_id":8,"total_lessons":2,"completed_lessons":1,"completion_percentage":50},"links":{"first":"http://localhost:8000/api/student/courses/1/progress?per_page=15&page=1","last":"http://localhost:8000/api/student/courses/1/progress?per_page=15&page=1","prev":null,"next":null},"meta":{"current_page":1,"from":1,"last_page":1,"links":[{"url":null,"label":"&laquo; Previous","active":false},{"url":"http://localhost:8000/api/student/courses/1/progress?per_page=15&page=1","label":"1","active":true},{"url":null,"label":"Next &raquo;","active":false}],"path":"http://localhost:8000/api/student/courses/1/progress","per_page":15,"to":1,"total":1}}
```

The summary counts all live lessons, independently of the current page.

### Review learner progress

After signing in as the course owner, `GET /api/instructor/courses/1/enrollments/8/progress?per_page=15&page=1` returns the same collection and summary structure for that enrollment. An admin uses `GET /api/admin/courses/1/enrollments/8/progress`. Both have no body and return `200`. Neither role can update progress through those manager URLs.

### Errors

Guests receive `401`. Unenrolled or revoked learners, unverified students, suspended users, unpublished courses, and instructor access to another instructor's roster receive `403`. Missing or deleted courses/lessons and an enrollment under the wrong course receive `404`. A manager `PUT` receives `405`. Missing or invalid `is_completed`, protected fields, or invalid pagination receive `422` with Laravel validation errors. Missing or stale CSRF tokens on a browser session write receive `419`.

## Verification and full code

The tests cover idempotence, timestamp clearing, summary and pagination, deleted lessons, authorization, scoped routes, validation, instructor learners, completed enrollment preservation and CSRF. They run with SQLite in memory. Live MySQL and Postman/browser operation remain unverified.

The following snapshots contain the full implementation, route wiring and test code.

### `server/app/Policies/LessonProgressPolicy.php`

```php
<?php

namespace App\Policies;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\User;

class LessonProgressPolicy
{
    public function learn(User $user, Course $course): bool
    {
        return $user->status === 'active' && in_array($user->role, ['student', 'instructor'], true)
            && ! $course->trashed() && $course->status === 'published' && $course->instructor_id !== $user->id
            && $course->enrollments()->where('student_id', $user->id)
                ->whereIn('status', ['active', 'completed'])->whereNull('revoked_at')->exists();
    }

    public function review(User $user, Enrollment $enrollment): bool
    {
        return ! $enrollment->course->trashed() && $user->can('view', $enrollment->course);
    }
}
```

### `server/app/Http/Requests/Progress/IndexProgressRequest.php`

```php
<?php

namespace App\Http\Requests\Progress;

use App\Models\LessonProgress;
use Illuminate\Foundation\Http\FormRequest;

class IndexProgressRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->routeIs('student.*')
            ? $this->user()->can('learn', [LessonProgress::class, $this->route('course')])
            : $this->user()->can('review', [LessonProgress::class, $this->route('enrollment')]);
    }

    public function rules(): array
    {
        return [
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ];
    }
}
```

### `server/app/Http/Requests/Progress/UpdateProgressRequest.php`

```php
<?php

namespace App\Http\Requests\Progress;

use App\Models\LessonProgress;
use Illuminate\Foundation\Http\FormRequest;

class UpdateProgressRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('learn', [LessonProgress::class, $this->route('course')]);
    }

    public function rules(): array
    {
        return [
            'is_completed' => ['required', 'boolean'],
            'enrollment_id' => ['prohibited'],
            'student_id' => ['prohibited'],
            'course_id' => ['prohibited'],
            'lesson_id' => ['prohibited'],
            'completed_at' => ['prohibited'],
        ];
    }
}
```

### `server/app/Http/Resources/Progress/LessonProgressResource.php`

```php
<?php

namespace App\Http\Resources\Progress;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LessonProgressResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'enrollment_id' => $this->enrollment_id,
            'lesson_id' => $this->lesson_id,
            'is_completed' => $this->completed_at !== null,
            'completed_at' => $this->completed_at?->toISOString(),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
```

### `server/app/Http/Controllers/Progress/LessonProgressController.php`

```php
<?php

namespace App\Http\Controllers\Progress;

use App\Http\Controllers\Controller;
use App\Http\Requests\Progress\IndexProgressRequest;
use App\Http\Requests\Progress\UpdateProgressRequest;
use App\Http\Resources\Progress\LessonProgressResource;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\LessonProgress;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class LessonProgressController extends Controller
{
    public function mine(IndexProgressRequest $request, Course $course): AnonymousResourceCollection
    {
        $enrollment = $course->enrollments()->where('student_id', $request->user()->id)->firstOrFail();

        return $this->listing($request, $course, $enrollment);
    }

    public function index(IndexProgressRequest $request, Course $course, Enrollment $enrollment): AnonymousResourceCollection
    {
        return $this->listing($request, $course, $enrollment);
    }

    public function show(Request $request, Course $course, Lesson $lesson): LessonProgressResource
    {
        Gate::authorize('learn', [LessonProgress::class, $course]);
        $enrollment = $course->enrollments()->where('student_id', $request->user()->id)->firstOrFail();
        $progress = $enrollment->lessonProgress()->where('lesson_id', $lesson->id)->first()
            ?? new LessonProgress(['enrollment_id' => $enrollment->id, 'lesson_id' => $lesson->id]);

        return new LessonProgressResource($progress);
    }

    public function update(UpdateProgressRequest $request, Course $course, Lesson $lesson): JsonResponse
    {
        [$progress, $created] = DB::transaction(function () use ($request, $course, $lesson): array {
            $parent = Course::query()->lockForUpdate()->findOrFail($course->id);
            $lockedLesson = $parent->lessons()->lockForUpdate()->findOrFail($lesson->id);
            $enrollment = $parent->enrollments()->where('student_id', $request->user()->id)->lockForUpdate()->first();
            Gate::authorize('learn', [LessonProgress::class, $parent]);
            $progress = $enrollment->lessonProgress()->where('lesson_id', $lockedLesson->id)->lockForUpdate()->first()
                ?? new LessonProgress(['enrollment_id' => $enrollment->id, 'lesson_id' => $lockedLesson->id]);
            $created = ! $progress->exists;
            $progress->completed_at = $request->boolean('is_completed') ? ($progress->completed_at ?? now()) : null;
            $progress->save();

            return [$progress, $created];
        });

        return (new LessonProgressResource($progress->refresh()))->response()->setStatusCode($created ? 201 : 200)
            ->header('Location', route('student.courses.lessons.progress.show', [$course, $lesson]));
    }

    private function progressQuery(Enrollment $enrollment): HasMany
    {
        return $enrollment->lessonProgress()->whereHas('lesson', fn ($query) => $query
            ->where('course_id', $enrollment->course_id)->whereNull('lessons.deleted_at'));
    }

    private function listing(IndexProgressRequest $request, Course $course, Enrollment $enrollment): AnonymousResourceCollection
    {
        $total = $course->lessons()->count();
        $completed = $this->progressQuery($enrollment)->whereNotNull('completed_at')->count();

        return LessonProgressResource::collection($this->progressQuery($enrollment)->orderBy('lesson_id')
            ->paginate($request->integer('per_page', 15))->withQueryString())->additional([
                'summary' => [
                    'enrollment_id' => $enrollment->id,
                    'total_lessons' => $total,
                    'completed_lessons' => $completed,
                    'completion_percentage' => $total === 0 ? 0 : (int) round(100 * $completed / $total),
                ],
            ]);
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

Route::prefix('student')->name('student.')->group(function () {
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

Route::prefix('instructor')->name('instructor.')->can('teach', Course::class)->group(function () {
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

Route::prefix('admin')->name('admin.')->middleware('admin')->group(function () {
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

### `server/tests/Feature/Progress/LessonProgressTest.php`

```php
<?php

namespace Tests\Feature\Progress;

use App\Models\Category;
use App\Models\Course;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LessonProgressTest extends TestCase
{
    use RefreshDatabase;

    public function test_reading_unrecorded_progress_does_not_write_and_completion_is_idempotent(): void
    {
        [$course, $lesson, $student, $enrollment] = $this->scenario();
        $this->actingAs($student, 'web');
        $url = $this->url($course, $lesson);
        $this->getJson($url)->assertOk()->assertJsonPath('data.id', null)->assertJsonPath('data.is_completed', false);
        $this->assertDatabaseCount('lesson_progress', 0);
        $response = $this->putJson($url, ['is_completed' => true])->assertCreated()->assertJsonPath('data.is_completed', true);
        $stamp = $response->json('data.completed_at');
        $response->assertHeader('Location', route('student.courses.lessons.progress.show', [$course, $lesson]));
        $this->travel(1)->hours();
        $this->putJson($url, ['is_completed' => true])->assertOk()->assertJsonPath('data.completed_at', $stamp);
        $this->assertDatabaseCount('lesson_progress', 1);
        $this->putJson($url, ['is_completed' => false])->assertOk()->assertJsonPath('data.completed_at', null);
        $this->getJson($url)->assertOk()->assertJsonPath('data.is_completed', false);
        $this->assertDatabaseCount('lesson_progress', 1);
        $this->assertSame('active', $enrollment->fresh()->status);
    }

    public function test_summary_counts_only_live_course_lessons_and_validates_pagination(): void
    {
        [$course, $lesson, $student, $enrollment] = $this->scenario();
        $second = $course->lessons()->create(['title' => 'Second', 'position' => 2]);
        $enrollment->lessonProgress()->create(['lesson_id' => $lesson->id, 'completed_at' => now()]);
        $enrollment->lessonProgress()->create(['lesson_id' => $second->id]);
        $this->actingAs($student, 'web');
        $url = '/api/student/courses/'.$course->id.'/progress';
        $this->getJson($url.'?per_page=1')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('summary.total_lessons', 2)->assertJsonPath('summary.completed_lessons', 1)
            ->assertJsonPath('summary.completion_percentage', 50)->assertJsonPath('meta.total', 2);
        $second->delete();
        $this->getJson($url)->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('summary.completion_percentage', 100);
        $this->getJson($url.'?per_page=101&page=0')->assertUnprocessable()->assertJsonValidationErrors(['per_page', 'page']);
        $this->assertDatabaseCount('lesson_progress', 2);
    }

    public function test_guests_unenrolled_revoked_and_unverified_users_cannot_write(): void
    {
        [$course, $lesson, $student, $enrollment] = $this->scenario();
        $url = $this->url($course, $lesson);
        $this->putJson($url, ['is_completed' => true])->assertUnauthorized();
        foreach ([User::factory()->create(), User::factory()->unverified()->create(),
            User::factory()->create(['status' => 'suspended'])] as $user) {
            $this->app['auth']->forgetGuards();
            $this->actingAs($user, 'web')->putJson($url, ['is_completed' => true])->assertForbidden();
        }
        $enrollment->update(['status' => 'revoked', 'revoked_at' => now()]);
        $this->app['auth']->forgetGuards();
        $this->actingAs($student, 'web')->putJson($url, ['is_completed' => true])->assertForbidden();
        $this->assertDatabaseCount('lesson_progress', 0);
    }

    public function test_other_enrollments_and_cross_course_lessons_cannot_be_targeted(): void
    {
        [$course, $lesson, $student, $enrollment, $owner] = $this->scenario();
        $otherStudent = User::factory()->create();
        $other = $course->enrollments()->create(['student_id' => $otherStudent->id]);
        $this->actingAs($student, 'web');
        $this->putJson($this->url($course, $lesson), ['is_completed' => true, 'enrollment_id' => $other->id])
            ->assertUnprocessable()->assertJsonValidationErrors('enrollment_id');
        $second = $owner->courses()->create(['title' => 'Other', 'slug' => 'other', 'description' => 'Other',
            'category_id' => $course->category_id, 'status' => 'published']);
        $wrongLesson = $second->lessons()->create(['title' => 'Other', 'position' => 1]);
        $this->getJson($this->url($course, $wrongLesson))->assertNotFound();
        $this->putJson($this->url($course, $wrongLesson), ['is_completed' => true])->assertNotFound();
        $this->putJson($this->url($course, $lesson), ['is_completed' => true, 'enrollment_id' => null])->assertCreated()
            ->assertJsonPath('data.enrollment_id', $enrollment->id);
        $this->assertDatabaseMissing('lesson_progress', ['enrollment_id' => $other->id]);
    }

    public function test_instructor_and_admin_can_read_but_only_course_owner_can_review_as_instructor(): void
    {
        [$course, $lesson, $student, $enrollment, $owner] = $this->scenario();
        $enrollment->lessonProgress()->create(['lesson_id' => $lesson->id, 'completed_at' => now()]);
        $url = '/api/instructor/courses/'.$course->id.'/enrollments/'.$enrollment->id.'/progress';
        $this->actingAs($owner, 'web')->getJson($url)->assertOk()->assertJsonPath('summary.completed_lessons', 1);
        $this->putJson($url, ['is_completed' => false])->assertStatus(405);
        $outsider = User::factory()->create(['role' => 'instructor']);
        $outsider->instructorProfile()->create(['approval_status' => 'approved']);
        $this->app['auth']->forgetGuards();
        $this->actingAs($outsider, 'web')->getJson($url)->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web')
            ->getJson(str_replace('/instructor/', '/admin/', $url))->assertOk();
        $this->app['auth']->forgetGuards();
        $this->actingAs($student, 'web')->getJson($url)->assertForbidden();
    }

    public function test_unpublished_and_deleted_parents_block_access_and_manager_enrollment_is_scoped(): void
    {
        [$course, $lesson, $student, $enrollment] = $this->scenario();
        $this->actingAs($student, 'web');
        $course->update(['status' => 'draft']);
        $this->getJson($this->url($course, $lesson))->assertForbidden();
        $course->update(['status' => 'published']);
        $lesson->delete();
        $this->getJson($this->url($course, $lesson))->assertNotFound();
        $lesson->restore();
        $course->delete();
        $this->getJson($this->url($course, $lesson))->assertNotFound();
        $this->app['auth']->forgetGuards();
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web')
            ->getJson('/api/admin/courses/99999/enrollments/'.$enrollment->id.'/progress')->assertNotFound();
    }

    public function test_validation_completed_enrollment_and_instructor_learning_are_supported(): void
    {
        [$course, $lesson, $student, $enrollment] = $this->scenario();
        $enrollment->update(['status' => 'completed', 'completed_at' => now()]);
        $this->actingAs($student, 'web');
        $url = $this->url($course, $lesson);
        $this->putJson($url, [])->assertUnprocessable()->assertJsonValidationErrors('is_completed');
        $this->putJson($url, ['is_completed' => 'yes', 'completed_at' => now()->toISOString()])
            ->assertUnprocessable()->assertJsonValidationErrors(['is_completed', 'completed_at']);
        $this->putJson($url, ['is_completed' => true])->assertCreated();
        $this->assertSame('completed', $enrollment->fresh()->status);
        $learner = User::factory()->create(['role' => 'instructor']);
        $course->enrollments()->create(['student_id' => $learner->id]);
        $this->app['auth']->forgetGuards();
        $this->actingAs($learner, 'web')->putJson($url, ['is_completed' => true])->assertCreated();
    }

    public function test_progress_writes_require_csrf(): void
    {
        [$course, $lesson, $student] = $this->scenario();
        $this->app['env'] = 'local';
        $this->actingAs($student, 'web')->withHeader('Origin', 'http://localhost:5173');
        $url = $this->url($course, $lesson);
        $this->withSession(['_token' => 'known'])->putJson($url, ['is_completed' => true])->assertStatus(419);
        $this->withSession(['_token' => 'known'])->withHeader('X-CSRF-TOKEN', 'known')
            ->putJson($url, ['is_completed' => true])->assertCreated();
    }

    private function scenario(): array
    {
        $owner = User::factory()->create(['role' => 'instructor']);
        $owner->instructorProfile()->create(['approval_status' => 'approved']);
        $category = Category::create(['name' => 'Development', 'slug' => 'development']);
        $course = $owner->courses()->create(['title' => 'Laravel', 'slug' => 'laravel', 'description' => 'Learn',
            'category_id' => $category->id, 'status' => 'published'])->refresh();
        $lesson = $course->lessons()->create(['title' => 'Introduction', 'position' => 1]);
        $student = User::factory()->create();
        $enrollment = $course->enrollments()->create(['student_id' => $student->id]);

        return [$course, $lesson, $student, $enrollment, $owner];
    }

    private function url(Course $course, $lesson): string
    {
        return '/api/student/courses/'.$course->id.'/lessons/'.$lesson->id.'/progress';
    }
}
```
