# Step 5: lessons CRUD API for courses

The [course and lesson authoring handoff](../course-and-lesson-authoring.md) records the later changes allowing owners to add lessons to published courses and omit the position on creation.

Lessons are managed through nested course routes. Approved instructors manage lessons in their own courses; active admins manage lessons across all nondeleted courses. The existing Lesson model, SoftDeletes, and unique course/position index are reused. No new migrations, packages, or frontend code are required.

## Artisan commands and file paths

Equivalent scaffolding commands from `server` (the files are already implemented):

```powershell
php artisan make:controller Lesson/LessonController --api
php artisan make:request Lesson/IndexLessonRequest
php artisan make:request Lesson/StoreLessonRequest
php artisan make:request Lesson/UpdateLessonRequest
php artisan make:resource Lesson/LessonResource
php artisan make:policy LessonPolicy --model=Lesson
php artisan make:test Lesson/LessonTest
php artisan route:list --path=lessons
```

Use PHP 8.4.1+ for the installed dependencies. The system-default PHP is still 8.3; an existing PHP 8.4.15 command is shown under verification.

| Path relative to server | Short explanation |
| --- | --- |
| app/Http/Controllers/Lesson/LessonController.php | Nested CRUD, position ordering, transactions/locks, safe assignments, and soft deletion. |
| app/Http/Requests/Lesson/IndexLessonRequest.php | Parent-course authorization and pagination validation. |
| app/Http/Requests/Lesson/StoreLessonRequest.php | Parent-course edit authorization; title, position, YouTube ID, content, and protected-field validation. |
| app/Http/Requests/Lesson/UpdateLessonRequest.php | Reuses field rules with full/partial update requirements and lesson edit authorization. |
| app/Http/Resources/Lesson/LessonResource.php | Explicit lesson fields, with no nested quiz answers or student data. |
| app/Policies/LessonPolicy.php | Reuses CoursePolicy ownership, approval, and course-state rules. Laravel automatically discovers the policy by its conventional path/name. |
| routes/api/instructor.php | Adds instructor-scoped courses.lessons apiResource routes. |
| routes/api/admin.php | Adds admin-scoped courses.lessons apiResource routes. |
| tests/Feature/Lesson/LessonTest.php | Integration tests for CRUD, scoping, permissions, validation, and history. |
| tests/Postman/TRENEDU-lessons.postman_collection.json | Prepared cookie-authenticated testing requests for both roles. |

The controller/requests/resource share the Lesson domain folder because both instructor and admin routes use the same implementation. Existing auth:sanctum, active, verified, instructor teach, and admin middleware remain in effect. No changes to models or CoursePolicy were needed.

## Authorization and course rules

| Action | Approved instructor | Active admin |
| --- | --- | --- |
| List/show | Lessons in own nondeleted course, regardless of course status | Lessons in any nondeleted course |
| Create/update/delete | Only in own draft or rejected course | Any nondeleted course, including published/pending_review/archived |

Students, missing/unapproved instructor profiles, suspended accounts, and instructors accessing another owner's course are rejected. Instructors cannot use admin routes. Admins use the admin prefix, as in the course API. Student email verification middleware does not require a separate student verification step for instructor/admin accounts.

Nested Route::apiResource('courses.lessons', ...)->scoped() makes Laravel resolve the lesson through the parent course's lessons relationship. A lesson from another course returns 404 even to an admin. Missing/soft-deleted courses and lessons return 404; a live lesson correctly nested under someone else's course returns 403 for an instructor.

Writes lock the parent course row and recheck policy permissions before changing a lesson. Updates/deletes also lock the lesson. This follows the same parent lock used by course status updates/deletion, preventing a lesson write from bypassing a course state change through these endpoints. Scoped route binding and the transactional query both check the parent-child relationship.

Lesson writes do not automatically change the course's status or published_at. Instructors must use the existing course review workflow for publication; admins can intentionally edit published course content directly.

## Fields and ordering

- title: required string on POST/PUT, maximum 255 characters.
- position: explicitly supplied positive integer on POST/PUT, from 1 to 4294967295, unique within the course. Positions can have gaps and need not start at 1. The same number may be used in a different course.
- youtube_id: optional, nullable 11-character YouTube video ID, not a URL.
- content: optional, nullable string up to 100,000 characters. The API stores text as supplied; any future frontend rendering HTML must sanitize it appropriately.
- A lesson may initially contain only a title and position, with video/content added later. No automatic publication-readiness check is introduced here.
- PATCH validates only supplied fields; title/position cannot be null/empty when supplied. Empty PATCH is a harmless no-op if editing is authorized. PUT requires title and position; omitted nullable content/video fields retain their existing values. Send null explicitly to clear either optional field.
- course_id comes exclusively from the URL and cannot be changed through the body. Created/updated/deleted timestamps are server-controlled. Controllers explicitly assign only title, position, youtube_id, and content; unknown fields and even empty prohibited fields cannot overwrite IDs or parent IDs.
- List defaults to 15 per page, permits 1-100, and orders by position then ID. Page must be a positive integer. Responses contain Laravel data/links/meta pagination. There are no unvalidated search/sort inputs.
- The database's existing unique index includes soft-deleted lessons, so deleted lesson positions remain reserved. Moving a live lesson to an unused position releases its previous position. Updates may retain the same position. Duplicate/occupied positions return 422; other lessons are not shifted automatically. There is no batch reorder endpoint in this step.
- Position availability is validated in the Form Request, then rechecked after locking the course to handle concurrent requests through this API. MySQL's unique index remains the final constraint. MySQL concurrency has not been tested against a running server.

## Deletion and history

DELETE uses Lesson::delete() with SoftDeletes. It returns 204, removes the lesson from normal lists, and makes subsequent show/update/delete requests return 404. No permanent-delete or restore API is exposed.

Resources, tasks, submissions, progress, and course enrollments are retained. Parent soft deletion does not cascade to child rows. Existing historical belongsTo relationships use withTrashed() so retained data can still resolve the lesson. Future resource/task/student endpoints must enforce parent visibility and enrollment permissions; this management API does not expose those records.

## Routes

Base URL: `http://localhost:8000`. Both course and lesson URL parameters are numeric IDs.

| Method | Instructor URL | Admin URL | Success |
| --- | --- | --- | --- |
| GET | /api/instructor/courses/{course}/lessons | /api/admin/courses/{course}/lessons | 200 |
| POST | /api/instructor/courses/{course}/lessons | /api/admin/courses/{course}/lessons | 201 |
| GET | /api/instructor/courses/{course}/lessons/{lesson} | /api/admin/courses/{course}/lessons/{lesson} | 200 |
| PUT/PATCH | /api/instructor/courses/{course}/lessons/{lesson} | /api/admin/courses/{course}/lessons/{lesson} | 200 |
| DELETE | /api/instructor/courses/{course}/lessons/{lesson} | /api/admin/courses/{course}/lessons/{lesson} | 204 |

## API testing setup and headers

Use the existing [authentication guide](step-4-authentication.md) to log in as an approved instructor or admin, and the [courses API](step-5-courses.md) to create a course. Instructor write examples require that course to be draft/rejected. Preserve the cookie session. Log out and initialize new CSRF cookies when switching accounts.

Every request sends:

```http
Accept: application/json
Origin: http://localhost:5173
```

For POST/PUT/PATCH/DELETE, also send the URL-decoded XSRF-TOKEN cookie from GET `/sanctum/csrf-cookie` as the `X-XSRF-TOKEN` header, and include the session cookie. JSON bodies send `Content-Type: application/json`. React will use credentials/cookies, not bearer tokens.

Import [the lessons Postman collection](../../server/tests/Postman/TRENEDU-lessons.postman_collection.json), set course_id/credentials locally, and initialize cookies. It captures lesson_id after creation. Choose unused position values for repeated runs; deleted slots remain reserved. This collection has not been run using Postman CLI; Laravel integration tests provide automated verification.

### Create a lesson

**POST** `http://localhost:8000/api/instructor/courses/1/lessons`

```json
{"title":"Introduction to Laravel","position":1,"youtube_id":"dQw4w9WgXcQ","content":"Welcome to the course."}
```

Expected **201**, plus `Location: http://localhost:8000/api/instructor/courses/1/lessons/1` (actual IDs/times vary):

```json
{"data":{"id":1,"course_id":1,"title":"Introduction to Laravel","youtube_id":"dQw4w9WgXcQ","content":"Welcome to the course.","position":1,"created_at":"2026-12-17T12:00:00.000000Z","updated_at":"2026-12-17T12:00:00.000000Z"}}
```

As admin, POST the same body to `/api/admin/courses/1/lessons`; its Location uses the admin prefix. No course_id or instructor_id belongs in the body.

### List course lessons

**GET** `http://localhost:8000/api/instructor/courses/1/lessons?per_page=15&page=1` (no body).

Expected **200**. The data array contains lesson resources ordered by position, with standard links and meta pagination. Example key response fields (additional pagination fields/links omitted here for readability):

```json
{"data":[{"id":1,"course_id":1,"title":"Introduction to Laravel","youtube_id":"dQw4w9WgXcQ","content":"Welcome to the course.","position":1,"created_at":"2026-12-17T12:00:00.000000Z","updated_at":"2026-12-17T12:00:00.000000Z"}],"meta":{"current_page":1,"per_page":15,"total":1,"last_page":1}}
```

An empty course returns data=[] and total=0. Admin equivalent: `/api/admin/courses/1/lessons`.

### Show a lesson

**GET** `http://localhost:8000/api/instructor/courses/1/lessons/1` (no body).

Expected **200**:

```json
{"data":{"id":1,"course_id":1,"title":"Introduction to Laravel","youtube_id":"dQw4w9WgXcQ","content":"Welcome to the course.","position":1,"created_at":"2026-12-17T12:00:00.000000Z","updated_at":"2026-12-17T12:00:00.000000Z"}}
```

Admin equivalent: `/api/admin/courses/1/lessons/1`.

### Replace editable lesson content

**PUT** `http://localhost:8000/api/instructor/courses/1/lessons/1`

```json
{"title":"Getting Started","position":2,"youtube_id":"dQw4w9WgXcQ","content":"Install Laravel and explore the project."}
```

Expected **200** (position 2 must be unused):

```json
{"data":{"id":1,"course_id":1,"title":"Getting Started","youtube_id":"dQw4w9WgXcQ","content":"Install Laravel and explore the project.","position":2,"created_at":"2026-12-17T12:00:00.000000Z","updated_at":"2026-12-17T12:05:00.000000Z"}}
```

Admin equivalent uses `/api/admin/courses/1/lessons/1`.

### Partial update or clear optional fields

**PATCH** `http://localhost:8000/api/instructor/courses/1/lessons/1`

```json
{"title":"Laravel Project Structure","youtube_id":null}
```

Expected **200**:

```json
{"data":{"id":1,"course_id":1,"title":"Laravel Project Structure","youtube_id":null,"content":"Install Laravel and explore the project.","position":2,"created_at":"2026-12-17T12:00:00.000000Z","updated_at":"2026-12-17T12:10:00.000000Z"}}
```

Only the supplied fields change. Use `{"position":3}` to move a lesson to an unused position. Admin uses the matching admin URL.

### Delete

**DELETE** `http://localhost:8000/api/instructor/courses/1/lessons/1` (no body; CSRF required), or the corresponding admin URL.

Expected **204**, empty body. The lesson is soft-deleted; its position and history remain stored. Future show/update/delete calls return 404, and the list excludes it.

### Validation and authorization errors

Duplicate lesson position returns **422**, for example during initial validation:

```json
{"message":"The position has already been taken.","errors":{"position":["The position has already been taken."]}}
```

If another request occupies the position between validation and locking, the transaction's recheck returns 422 with `This position is already used in this course.` Invalid position/YouTube/content/title input also returns 422 with field errors.

Guests get 401. Nonowners, students, unapproved/suspended accounts, and instructor writes to locked course states get 403. Wrong parent/lesson pairings and missing/soft-deleted records get 404. Missing/stale CSRF state returns 419. Local APP_DEBUG=true can add error diagnostic fields; error text may vary by locale.

## Verification

The lesson integration tests cover owner/admin CRUD, scoped parent-child binding (including admin requests), cross-owner isolation, state-based write restrictions, unapproved/suspended roles, per-course position uniqueness, reserved deleted positions, moving lessons, nullable fields, protected IDs, pagination/order, CSRF, missing/deleted parents, and preserved tasks/resources/submissions/progress after deletion.

Run from `server`:

```powershell
& 'C:\wamp64\bin\php\php8.4.15\php.exe' -n -d extension_dir=C:\wamp64\bin\php\php8.4.15\ext -d extension=pdo_sqlite -d extension=mbstring -d extension=openssl -d extension=fileinfo vendor/phpunit/phpunit/phpunit tests/Feature/Lesson/LessonTest.php
```

Tests use isolated SQLite in memory and do not modify the application database. Live MySQL execution/concurrency, browser behavior, and Postman operation remain unverified. No migration is required for this feature.

## Full code

Complete implementation, policy, route wiring, and tests follow. Paths are relative to the repository root.

### server/app/Policies/LessonPolicy.php

```php
<?php

namespace App\Policies;

use App\Models\Course;
use App\Models\Lesson;
use App\Models\User;

class LessonPolicy
{
    public function viewAny(User $user, Course $course): bool
    {
        return ! $course->trashed() && $user->can('view', $course);
    }

    public function view(User $user, Lesson $lesson): bool
    {
        return $this->viewAny($user, $lesson->course);
    }

    public function create(User $user, Course $course): bool
    {
        return ! $course->trashed() && $user->can('update', $course);
    }

    public function update(User $user, Lesson $lesson): bool
    {
        return $this->create($user, $lesson->course);
    }

    public function delete(User $user, Lesson $lesson): bool
    {
        return $this->update($user, $lesson);
    }
}
```

### server/app/Http/Requests/Lesson/IndexLessonRequest.php

```php
<?php

namespace App\Http\Requests\Lesson;

use App\Models\Lesson;
use Illuminate\Foundation\Http\FormRequest;

class IndexLessonRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('viewAny', [Lesson::class, $this->route('course')]);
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

### server/app/Http/Requests/Lesson/StoreLessonRequest.php

```php
<?php

namespace App\Http\Requests\Lesson;

use App\Models\Lesson;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreLessonRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('create', [Lesson::class, $this->route('course')]);
    }

    public function rules(): array
    {
        return $this->lessonRules(['required']);
    }

    protected function lessonRules(array $presence): array
    {
        return [
            'title' => [...$presence, 'string', 'max:255'],
            'position' => [...$presence, 'integer', 'min:1', 'max:4294967295',
                Rule::unique('lessons', 'position')->where('course_id', $this->route('course')->id)
                    ->ignore($this->route('lesson'))],
            'youtube_id' => ['sometimes', 'nullable', 'string', 'regex:/^[A-Za-z0-9_-]{11}$/'],
            'content' => ['sometimes', 'nullable', 'string', 'max:100000'],
            'course_id' => ['prohibited'],
            'deleted_at' => ['prohibited'],
            'created_at' => ['prohibited'],
            'updated_at' => ['prohibited'],
        ];
    }
}
```

### server/app/Http/Requests/Lesson/UpdateLessonRequest.php

```php
<?php

namespace App\Http\Requests\Lesson;

class UpdateLessonRequest extends StoreLessonRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('lesson'));
    }

    public function rules(): array
    {
        return $this->lessonRules($this->isMethod('PATCH') ? ['sometimes', 'required'] : ['required']);
    }
}
```

### server/app/Http/Resources/Lesson/LessonResource.php

```php
<?php

namespace App\Http\Resources\Lesson;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LessonResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'course_id' => $this->course_id,
            'title' => $this->title,
            'youtube_id' => $this->youtube_id,
            'content' => $this->content,
            'position' => $this->position,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
```

### server/app/Http/Controllers/Lesson/LessonController.php

```php
<?php

namespace App\Http\Controllers\Lesson;

use App\Http\Controllers\Controller;
use App\Http\Requests\Lesson\IndexLessonRequest;
use App\Http\Requests\Lesson\StoreLessonRequest;
use App\Http\Requests\Lesson\UpdateLessonRequest;
use App\Http\Resources\Lesson\LessonResource;
use App\Models\Course;
use App\Models\Lesson;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class LessonController extends Controller
{
    public function index(IndexLessonRequest $request, Course $course): AnonymousResourceCollection
    {
        $lessons = $course->lessons()->orderBy('position')->orderBy('id')
            ->paginate($request->integer('per_page', 15))->withQueryString();

        return LessonResource::collection($lessons);
    }

    public function store(StoreLessonRequest $request, Course $course): JsonResponse
    {
        $lesson = DB::transaction(function () use ($request, $course): Lesson {
            $parent = Course::query()->lockForUpdate()->findOrFail($course->id);
            Gate::authorize('create', [Lesson::class, $parent]);
            $this->ensurePositionAvailable($parent, $request->integer('position'));

            return $parent->lessons()->create($request->safe()->only(['title', 'position', 'youtube_id', 'content']));
        });
        $prefix = $request->user()->role === 'admin' ? 'admin' : 'instructor';

        return (new LessonResource($lesson->refresh()))->response()->setStatusCode(201)
            ->header('Location', route($prefix.'.courses.lessons.show', [$course, $lesson]));
    }

    public function show(Course $course, Lesson $lesson): LessonResource
    {
        Gate::authorize('view', $lesson);

        return new LessonResource($lesson);
    }

    public function update(UpdateLessonRequest $request, Course $course, Lesson $lesson): LessonResource
    {
        $updated = DB::transaction(function () use ($request, $course, $lesson): Lesson {
            $parent = Course::query()->lockForUpdate()->findOrFail($course->id);
            $locked = $parent->lessons()->lockForUpdate()->findOrFail($lesson->id);
            $locked->setRelation('course', $parent);
            Gate::authorize('update', $locked);
            $locked->fill($request->safe()->only(['title', 'position', 'youtube_id', 'content']));
            $this->ensurePositionAvailable($parent, $locked->position, $locked);
            $locked->save();

            return $locked;
        });

        return new LessonResource($updated->refresh());
    }

    public function destroy(Course $course, Lesson $lesson): Response
    {
        Gate::authorize('delete', $lesson);

        DB::transaction(function () use ($course, $lesson): void {
            $parent = Course::query()->lockForUpdate()->findOrFail($course->id);
            $locked = $parent->lessons()->lockForUpdate()->findOrFail($lesson->id);
            $locked->setRelation('course', $parent);
            Gate::authorize('delete', $locked);
            $locked->delete();
        });

        return response()->noContent();
    }

    private function ensurePositionAvailable(Course $course, int $position, ?Lesson $lesson = null): void
    {
        $query = $course->lessons()->withTrashed()->where('position', $position);

        if ($lesson !== null) {
            $query->where('id', '!=', $lesson->id);
        }

        if ($query->exists()) {
            throw ValidationException::withMessages(['position' => ['This position is already used in this course.']]);
        }
    }
}
```

### server/routes/api.php

```php
<?php

use App\Http\Controllers\Auth\CurrentUserController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth:sanctum', 'active', 'verified'])->group(function () {
    Route::get('/user', CurrentUserController::class)->name('user.show');
    require __DIR__.'/api/admin.php';
    require __DIR__.'/api/instructor.php';
});
```

### server/routes/api/instructor.php

```php
<?php

use App\Http\Controllers\Course\CourseController;
use App\Http\Controllers\Lesson\LessonController;
use App\Models\Course;
use Illuminate\Support\Facades\Route;

Route::prefix('instructor')->name('instructor.')->can('teach', Course::class)->group(function () {
    Route::apiResource('courses', CourseController::class);
    Route::apiResource('courses.lessons', LessonController::class)->scoped();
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

Route::prefix('admin')->name('admin.')->middleware('admin')->group(function () {
    Route::apiResource('categories', CategoryController::class);
    Route::apiResource('courses', CourseController::class);
    Route::apiResource('courses.lessons', LessonController::class)->scoped();
    Route::apiResource('instructors', InstructorController::class)->only('store');
});
```

### server/tests/Feature/Lesson/LessonTest.php

```php
<?php

namespace Tests\Feature\Lesson;

use App\Models\Category;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LessonTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_create_show_replace_patch_and_soft_delete_a_lesson(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $this->actingAs($instructor, 'web');
        $url = $this->url($course);
        $response = $this->postJson($url, ['title' => 'Introduction', 'position' => 1, 'id' => 999])->assertCreated()
            ->assertJsonPath('data.course_id', $course->id)->assertJsonPath('data.position', 1)
            ->assertJsonPath('data.content', null)->assertJsonPath('data.youtube_id', null)
            ->assertJsonMissingPath('data.tasks')->assertJsonMissingPath('data.course');
        $id = $response->json('data.id');
        $response->assertHeader('Location', route('instructor.courses.lessons.show', [$course, $id]));
        $this->assertNotSame(999, $id);
        $this->getJson($url.'/'.$id)->assertOk()->assertJsonStructure([
            'data' => ['id', 'course_id', 'title', 'position', 'content', 'youtube_id', 'created_at', 'updated_at'],
        ]);
        $this->putJson($url.'/'.$id, ['title' => 'Getting Started', 'position' => 2,
            'content' => 'Welcome to Laravel.', 'youtube_id' => 'dQw4w9WgXcQ'])
            ->assertOk()->assertJsonPath('data.position', 2)->assertJsonPath('data.content', 'Welcome to Laravel.');
        $this->patchJson($url.'/'.$id, ['title' => 'Updated Introduction', 'youtube_id' => null])
            ->assertOk()->assertJsonPath('data.title', 'Updated Introduction')
            ->assertJsonPath('data.youtube_id', null)->assertJsonPath('data.content', 'Welcome to Laravel.');
        $this->patchJson($url.'/'.$id, ['position' => 2])->assertOk();
        $this->deleteJson($url.'/'.$id)->assertNoContent();
        $this->assertSoftDeleted('lessons', ['id' => $id]);
        $this->getJson($url.'/'.$id)->assertNotFound();
        $this->deleteJson($url.'/'.$id)->assertNotFound();
        $this->getJson($url)->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_nested_binding_rejects_a_lesson_from_another_course_even_for_admins(): void
    {
        $instructor = $this->instructor();
        $first = $this->course($instructor);
        $second = $this->course($instructor);
        $lesson = $this->lesson($first);
        foreach ([$instructor, User::factory()->create(['role' => 'admin'])] as $user) {
            $this->app['auth']->forgetGuards();
            $this->actingAs($user, 'web');
            $url = $this->url($second, $user->role).'/'.$lesson->id;
            foreach (['GET', 'PUT', 'PATCH', 'DELETE'] as $method) {
                $this->json($method, $url, ['title' => 'Attempt', 'position' => 2])->assertNotFound();
            }
        }
        $this->assertSame('Introduction', $lesson->fresh()->title);
    }

    public function test_instructors_cannot_manage_another_instructors_lessons(): void
    {
        $course = $this->course($this->instructor());
        $lesson = $this->lesson($course);
        $this->actingAs($this->instructor(), 'web');
        $url = $this->url($course);
        $this->getJson($url)->assertForbidden();
        $this->postJson($url, ['title' => 'Attempt', 'position' => 2])->assertForbidden();
        foreach (['GET', 'PUT', 'PATCH', 'DELETE'] as $method) {
            $this->json($method, $url.'/'.$lesson->id, ['title' => 'Attempt', 'position' => 2])->assertForbidden();
        }
        $this->assertDatabaseCount('lessons', 1);
    }

    public function test_course_status_controls_instructor_writes_but_allows_owner_reads(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $lesson = $this->lesson($course);
        $this->actingAs($instructor, 'web');
        $url = $this->url($course);
        foreach (['pending_review', 'published', 'archived'] as $status) {
            $course->update(['status' => $status]);
            $this->getJson($url)->assertOk();
            $this->getJson($url.'/'.$lesson->id)->assertOk();
            $this->postJson($url, ['title' => 'Attempt', 'position' => 2])->assertForbidden();
            $this->patchJson($url.'/'.$lesson->id, ['title' => 'Attempt'])->assertForbidden();
            $this->deleteJson($url.'/'.$lesson->id)->assertForbidden();
        }
        $course->update(['status' => 'rejected']);
        $this->patchJson($url.'/'.$lesson->id, ['title' => 'Corrected'])->assertOk();
        $this->postJson($url, ['title' => 'Another lesson', 'position' => 2])->assertCreated();
    }

    public function test_admin_can_manage_lessons_in_any_non_deleted_course(): void
    {
        $course = $this->course($this->instructor());
        $course->update(['status' => 'published']);
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web');
        $url = $this->url($course, 'admin');
        $response = $this->postJson($url, ['title' => 'Admin Lesson', 'position' => 1])->assertCreated();
        $id = $response->json('data.id');
        $response->assertHeader('Location', route('admin.courses.lessons.show', [$course, $id]));
        $this->getJson($url)->assertOk()->assertJsonCount(1, 'data');
        $this->getJson($url.'/'.$id)->assertOk();
        $this->patchJson($url.'/'.$id, ['content' => 'Admin update'])->assertOk();
        $this->deleteJson($url.'/'.$id)->assertNoContent();
        $this->assertSame('published', $course->fresh()->status);
    }

    public function test_positions_are_unique_per_course_including_soft_deleted_lessons(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $other = $this->course($instructor);
        $first = $this->lesson($course, 1);
        $second = $this->lesson($course, 2);
        $this->actingAs($instructor, 'web');
        $this->postJson($this->url($course), ['title' => 'Duplicate', 'position' => 1])
            ->assertUnprocessable()->assertJsonValidationErrors('position');
        $this->postJson($this->url($other), ['title' => 'Allowed in another course', 'position' => 1])->assertCreated();
        $this->patchJson($this->url($course).'/'.$second->id, ['position' => 1])
            ->assertUnprocessable()->assertJsonValidationErrors('position');
        $this->deleteJson($this->url($course).'/'.$first->id)->assertNoContent();
        $this->postJson($this->url($course), ['title' => 'Still reserved', 'position' => 1])
            ->assertUnprocessable()->assertJsonValidationErrors('position');
        $this->patchJson($this->url($course).'/'.$second->id, ['position' => 3])->assertOk();
        $this->postJson($this->url($course), ['title' => 'Freed slot', 'position' => 2])->assertCreated();
    }

    public function test_validation_bounds_protected_fields_and_put_required_fields(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $lesson = $this->lesson($course);
        $this->actingAs($instructor, 'web');
        $url = $this->url($course);
        $this->postJson($url, [])->assertUnprocessable()->assertJsonValidationErrors(['title', 'position']);
        foreach ([0, -1, 1.5, 4294967296] as $position) {
            $this->postJson($url, ['title' => 'Invalid position', 'position' => $position])
                ->assertUnprocessable()->assertJsonValidationErrors('position');
        }
        $this->postJson($url, ['title' => str_repeat('a', 256), 'position' => 2,
            'content' => str_repeat('a', 100001), 'youtube_id' => 'https://youtube.com/example',
            'course_id' => $course->id, 'deleted_at' => now()->toISOString()])
            ->assertUnprocessable()->assertJsonValidationErrors(['title', 'content', 'youtube_id', 'course_id', 'deleted_at']);
        $this->putJson($url.'/'.$lesson->id, ['title' => 'Incomplete'])->assertUnprocessable()->assertJsonValidationErrors('position');
        $this->patchJson($url.'/'.$lesson->id, ['position' => null, 'title' => null])
            ->assertUnprocessable()->assertJsonValidationErrors(['title', 'position']);
        $this->patchJson($url.'/'.$lesson->id, ['course_id' => $course->id])
            ->assertUnprocessable()->assertJsonValidationErrors('course_id');
        $this->patchJson($url.'/'.$lesson->id, ['course_id' => null, 'id' => 999])->assertOk()
            ->assertJsonPath('data.course_id', $course->id)->assertJsonPath('data.id', $lesson->id);
    }

    public function test_index_orders_by_position_and_validates_pagination(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $this->lesson($course, 30);
        $first = $this->lesson($course, 10);
        $second = $this->lesson($course, 20);
        $this->actingAs($instructor, 'web');
        $url = $this->url($course);
        $this->getJson($url)->assertOk()->assertJsonPath('data.0.id', $first->id)->assertJsonPath('meta.per_page', 15);
        $this->getJson($url.'?per_page=1&page=2')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $second->id)->assertJsonPath('meta.total', 3);
        $this->getJson($url.'?per_page=101&page=0')->assertUnprocessable()->assertJsonValidationErrors(['page', 'per_page']);
    }

    public function test_guests_students_unapproved_instructors_and_suspended_users_are_blocked(): void
    {
        $course = $this->course($this->instructor());
        $lesson = $this->lesson($course);
        $url = $this->url($course);
        $actions = [['GET', $url], ['POST', $url], ['GET', $url.'/'.$lesson->id], ['PUT', $url.'/'.$lesson->id],
            ['PATCH', $url.'/'.$lesson->id], ['DELETE', $url.'/'.$lesson->id]];
        foreach ($actions as [$method, $path]) {
            $this->json($method, $path)->assertUnauthorized();
        }
        foreach ([User::factory()->create(), $this->instructor('pending'), $this->instructor('rejected'),
            User::factory()->create(['role' => 'instructor']), User::factory()->create(['role' => 'admin', 'status' => 'suspended'])] as $user) {
            $this->app['auth']->forgetGuards();
            $this->actingAs($user, 'web');
            foreach ($actions as [$method, $path]) {
                $this->json($method, $path, ['title' => 'Attempt', 'position' => 2])->assertForbidden();
            }
        }
    }

    public function test_instructors_cannot_use_admin_lesson_routes(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $lesson = $this->lesson($course);
        $this->actingAs($instructor, 'web');
        $url = $this->url($course, 'admin');
        $this->getJson($url)->assertForbidden();
        $this->postJson($url, ['title' => 'Attempt', 'position' => 2])->assertForbidden();
        foreach (['GET', 'PUT', 'PATCH', 'DELETE'] as $method) {
            $this->json($method, $url.'/'.$lesson->id, ['title' => 'Attempt', 'position' => 2])->assertForbidden();
        }
    }

    public function test_deleted_and_missing_parents_or_lessons_cannot_be_accessed(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $lesson = $this->lesson($course);
        $course->delete();
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web');
        $url = $this->url($course, 'admin');
        $this->getJson($url)->assertNotFound();
        $this->postJson($url, ['title' => 'Attempt', 'position' => 2])->assertNotFound();
        foreach (['GET', 'PUT', 'PATCH', 'DELETE'] as $method) {
            $this->json($method, $url.'/'.$lesson->id, ['title' => 'Attempt', 'position' => 2])->assertNotFound();
        }
        $course->restore();
        $this->getJson($url.'/99999')->assertNotFound();
        $this->getJson('/api/admin/courses/99999/lessons')->assertNotFound();
    }

    public function test_deletion_preserves_tasks_resources_submissions_and_progress(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $lesson = $this->lesson($course);
        $resource = $lesson->resources()->create(['title' => 'Notes', 'file_url' => 'resources/notes.pdf']);
        $task = $lesson->tasks()->create(['title' => 'Assignment', 'type' => 'assignment']);
        $student = User::factory()->create();
        $submission = $task->submissions()->create(['student_id' => $student->id]);
        $enrollment = $course->enrollments()->create(['student_id' => $student->id]);
        $progress = $enrollment->lessonProgress()->create(['lesson_id' => $lesson->id, 'completed_at' => now()]);
        $this->actingAs($instructor, 'web')->deleteJson($this->url($course).'/'.$lesson->id)->assertNoContent();
        $this->assertTrue($resource->fresh()->lesson->trashed());
        $this->assertTrue($task->fresh()->lesson->trashed());
        $this->assertTrue($progress->fresh()->lesson->trashed());
        $this->assertNotNull($submission->fresh());
        $this->assertNotNull($progress->fresh()->completed_at);
    }

    public function test_stateful_lesson_writes_require_csrf(): void
    {
        $this->app['env'] = 'local';
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $this->actingAs($instructor, 'web')->withHeader('Origin', 'http://localhost:5173');
        $body = ['title' => 'Introduction', 'position' => 1];
        $this->withSession(['_token' => 'known-csrf'])->postJson($this->url($course), $body)->assertStatus(419);
        $this->withSession(['_token' => 'known-csrf'])->withHeader('X-CSRF-TOKEN', 'known-csrf')
            ->postJson($this->url($course), $body)->assertCreated();
    }

    private function instructor(string $approval = 'approved'): User
    {
        $user = User::factory()->create(['role' => 'instructor']);
        $user->instructorProfile()->create(['approval_status' => $approval]);

        return $user;
    }

    private function course(User $instructor): Course
    {
        $category = Category::firstOrCreate(['slug' => 'development'], ['name' => 'Development']);

        return $instructor->courses()->create(['category_id' => $category->id,
            'title' => 'Laravel Basics', 'slug' => 'course-'.Course::withTrashed()->count(), 'description' => 'Learn Laravel.'])->refresh();
    }

    private function lesson(Course $course, int $position = 1): Lesson
    {
        return $course->lessons()->create(['title' => 'Introduction', 'position' => $position]);
    }

    private function url(Course $course, string $role = 'instructor'): string
    {
        return '/api/'.$role.'/courses/'.$course->id.'/lessons';
    }
}
```
