# Lesson resource management

Use the [Postman collection](../../server/tests/Postman/TRENEDU-resources.postman_collection.json) or follow the examples below. Set role to instructor or admin, enter credentials locally, and select an existing course_id and lesson_id. The collection captures resource_id on creation and deletes that example at the end. Use a fresh cookie session when switching roles.

Approved instructors can read links in their own courses and write in draft or rejected courses. Active admins can manage links in any nondeleted course and lesson. Scoped route binding checks both parent IDs. The policy delegates permissions to the existing lesson and course policies. Writes lock the course and lesson and recheck authorization inside a transaction.

## Commands

Run from server with PHP 8.4.1+ and the installed dependencies. The make commands illustrate scaffolding for files already present. No migration is needed.

```powershell
php artisan make:controller Lesson/ResourceController --api
php artisan make:request Lesson/IndexResourceRequest
php artisan make:request Lesson/StoreResourceRequest
php artisan make:request Lesson/UpdateResourceRequest
php artisan make:resource Lesson/ResourceResource
php artisan make:policy ResourcePolicy --model=Resource
php artisan make:test Lesson/ResourceTest
php artisan route:list --path=resources
php artisan test --filter=ResourceTest
```

## Request and response examples

Use http://localhost:8000 as the base. Replace /instructor/ with /admin/ for the same actions as an admin. First GET /sanctum/csrf-cookie (204), then POST /login with your email and password as JSON (200). Keep cookies enabled and use the latest URL-decoded XSRF-TOKEN cookie on every write including login. See [authentication](step-4-authentication.md).

```http
Accept: application/json
Origin: http://localhost:5173
Content-Type: application/json
X-XSRF-TOKEN: <decoded cookie for writes>
```

POST and PUT require title (1–255 characters) and file_url (absolute HTTP or HTTPS URL up to 2048 characters). PATCH changes only submitted fields. The parent comes from the URL. The API stores links without uploading or downloading files. Lists sort by ID ascending and accept page ≥ 1 and per_page from 1 to 100 (default 15).

### Create

`POST /api/instructor/courses/1/lessons/2/resources`

```json
{"title":"Lesson Notes","file_url":"https://example.com/notes.pdf"}
```

Expected **201** with Location pointing to the new item URL.

```json
{"data":{"id":3,"lesson_id":2,"title":"Lesson Notes","file_url":"https://example.com/notes.pdf","created_at":"2026-12-17T12:00:00.000000Z","updated_at":"2026-12-17T12:00:00.000000Z"}}
```

### List

`GET /api/instructor/courses/1/lessons/2/resources?per_page=15&page=1`

No request body.

Expected **200** (pagination links and extra metadata omitted).

```json
{"data":[{"id":3,"lesson_id":2,"title":"Lesson Notes","file_url":"https://example.com/notes.pdf","created_at":"2026-12-17T12:00:00.000000Z","updated_at":"2026-12-17T12:00:00.000000Z"}],"meta":{"current_page":1,"per_page":15,"total":1}}
```

### Show

`GET /api/instructor/courses/1/lessons/2/resources/3`

No request body.

Expected **200**.

```json
{"data":{"id":3,"lesson_id":2,"title":"Lesson Notes","file_url":"https://example.com/notes.pdf","created_at":"2026-12-17T12:00:00.000000Z","updated_at":"2026-12-17T12:00:00.000000Z"}}
```

### Replace

`PUT /api/instructor/courses/1/lessons/2/resources/3`

```json
{"title":"Practice","file_url":"https://example.com/practice.pdf"}
```

Expected **200**.

```json
{"data":{"id":3,"lesson_id":2,"title":"Practice","file_url":"https://example.com/practice.pdf","created_at":"2026-12-17T12:00:00.000000Z","updated_at":"2026-12-17T12:01:00.000000Z"}}
```

### Rename

`PATCH /api/instructor/courses/1/lessons/2/resources/3`

```json
{"title":"Week 1 practice"}
```

Expected **200**.

```json
{"data":{"id":3,"lesson_id":2,"title":"Week 1 practice","file_url":"https://example.com/practice.pdf","created_at":"2026-12-17T12:00:00.000000Z","updated_at":"2026-12-17T12:02:00.000000Z"}}
```

### Delete created link

`DELETE /api/instructor/courses/1/lessons/2/resources/3`

No request body.

Expected **204** with an empty body. This permanently removes the link record and leaves the external file intact.

## Errors

Guests receive 401. Unauthorized roles, other owners and locked instructor edits receive 403. Missing, deleted or mismatched parents and missing resources return 404. Stale CSRF state returns 419. Invalid fields return 422. For example, PATCH with {"file_url":"notes.pdf"} produces a validation error under errors.file_url.

## Full source and file paths

The requests validate input, ResourceResource controls the JSON fields, and ResourceController handles persistence. The following snapshots include the policy, route groups and integration tests.


### server/app/Policies/ResourcePolicy.php

```php
<?php

namespace App\Policies;

use App\Models\Lesson;
use App\Models\Resource;
use App\Models\User;

class ResourcePolicy
{
    public function viewAny(User $user, Lesson $lesson): bool
    {
        return ! $lesson->trashed() && $user->can('view', $lesson);
    }

    public function view(User $user, Resource $resource): bool
    {
        return $this->viewAny($user, $resource->lesson);
    }

    public function create(User $user, Lesson $lesson): bool
    {
        return ! $lesson->trashed() && $user->can('update', $lesson);
    }

    public function update(User $user, Resource $resource): bool
    {
        return $this->create($user, $resource->lesson);
    }

    public function delete(User $user, Resource $resource): bool
    {
        return $this->update($user, $resource);
    }
}
```

### server/app/Http/Requests/Lesson/IndexResourceRequest.php

```php
<?php

namespace App\Http\Requests\Lesson;

use App\Models\Resource;
use Illuminate\Foundation\Http\FormRequest;

class IndexResourceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('viewAny', [Resource::class, $this->route('lesson')]);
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

### server/app/Http/Requests/Lesson/StoreResourceRequest.php

```php
<?php

namespace App\Http\Requests\Lesson;

use App\Models\Resource;
use Illuminate\Foundation\Http\FormRequest;

class StoreResourceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('create', [Resource::class, $this->route('lesson')]);
    }

    public function rules(): array
    {
        return $this->resourceRules(['required']);
    }

    protected function resourceRules(array $presence): array
    {
        return [
            'title' => [...$presence, 'string', 'max:255'],
            'file_url' => [...$presence, 'string', 'url:http,https', 'max:2048'],
            'lesson_id' => ['prohibited'],
            'course_id' => ['prohibited'],
            'created_at' => ['prohibited'],
            'updated_at' => ['prohibited'],
        ];
    }
}
```

### server/app/Http/Requests/Lesson/UpdateResourceRequest.php

```php
<?php

namespace App\Http\Requests\Lesson;

class UpdateResourceRequest extends StoreResourceRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('resource'));
    }

    public function rules(): array
    {
        return $this->resourceRules($this->isMethod('PATCH') ? ['sometimes', 'required'] : ['required']);
    }
}
```

### server/app/Http/Resources/Lesson/ResourceResource.php

```php
<?php

namespace App\Http\Resources\Lesson;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ResourceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'lesson_id' => $this->lesson_id,
            'title' => $this->title,
            'file_url' => $this->file_url,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
```

### server/app/Http/Controllers/Lesson/ResourceController.php

```php
<?php

namespace App\Http\Controllers\Lesson;

use App\Http\Controllers\Controller;
use App\Http\Requests\Lesson\IndexResourceRequest;
use App\Http\Requests\Lesson\StoreResourceRequest;
use App\Http\Requests\Lesson\UpdateResourceRequest;
use App\Http\Resources\Lesson\ResourceResource;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\Resource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class ResourceController extends Controller
{
    public function index(IndexResourceRequest $request, Course $course, Lesson $lesson): AnonymousResourceCollection
    {
        $resources = $lesson->resources()->orderBy('id')
            ->paginate($request->integer('per_page', 15))->withQueryString();

        return ResourceResource::collection($resources);
    }

    public function store(StoreResourceRequest $request, Course $course, Lesson $lesson): JsonResponse
    {
        $resource = DB::transaction(function () use ($request, $course, $lesson): Resource {
            $parent = $this->lockLesson($course, $lesson);
            Gate::authorize('create', [Resource::class, $parent]);

            return $parent->resources()->create($request->safe()->only(['title', 'file_url']));
        });
        $prefix = $request->user()->role === 'admin' ? 'admin' : 'instructor';

        return (new ResourceResource($resource->refresh()))->response()->setStatusCode(201)
            ->header('Location', route($prefix.'.courses.lessons.resources.show', [$course, $lesson, $resource]));
    }

    public function show(Course $course, Lesson $lesson, Resource $resource): ResourceResource
    {
        Gate::authorize('view', $resource);

        return new ResourceResource($resource);
    }

    public function update(UpdateResourceRequest $request, Course $course, Lesson $lesson, Resource $resource): ResourceResource
    {
        $updated = DB::transaction(function () use ($request, $course, $lesson, $resource): Resource {
            $parent = $this->lockLesson($course, $lesson);
            $locked = $parent->resources()->lockForUpdate()->findOrFail($resource->id);
            $locked->setRelation('lesson', $parent);
            Gate::authorize('update', $locked);
            $locked->fill($request->safe()->only(['title', 'file_url']));
            $locked->save();

            return $locked;
        });

        return new ResourceResource($updated->refresh());
    }

    public function destroy(Course $course, Lesson $lesson, Resource $resource): Response
    {
        Gate::authorize('delete', $resource);

        DB::transaction(function () use ($course, $lesson, $resource): void {
            $parent = $this->lockLesson($course, $lesson);
            $locked = $parent->resources()->lockForUpdate()->findOrFail($resource->id);
            $locked->setRelation('lesson', $parent);
            Gate::authorize('delete', $locked);
            $locked->delete();
        });

        return response()->noContent();
    }

    private function lockLesson(Course $course, Lesson $lesson): Lesson
    {
        $lockedCourse = Course::query()->lockForUpdate()->findOrFail($course->id);
        $lockedLesson = $lockedCourse->lessons()->lockForUpdate()->findOrFail($lesson->id);
        $lockedLesson->setRelation('course', $lockedCourse);

        return $lockedLesson;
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

### server/routes/api/admin.php

```php
<?php

use App\Http\Controllers\Admin\InstructorController;
use App\Http\Controllers\Admin\CategoryController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Course\CourseController;
use App\Http\Controllers\Lesson\LessonController;
use App\Http\Controllers\Lesson\ResourceController;

Route::prefix('admin')->name('admin.')->middleware('admin')->group(function () {
    Route::apiResource('categories', CategoryController::class);
    Route::apiResource('courses', CourseController::class);
    Route::apiResource('courses.lessons', LessonController::class)->scoped();
    Route::apiResource('courses.lessons.resources', ResourceController::class)->scoped();
    Route::apiResource('instructors', InstructorController::class)->only('store');
});
```

### server/routes/api/instructor.php

```php
<?php

use App\Http\Controllers\Course\CourseController;
use App\Http\Controllers\Lesson\LessonController;
use App\Http\Controllers\Lesson\ResourceController;
use App\Models\Course;
use Illuminate\Support\Facades\Route;

Route::prefix('instructor')->name('instructor.')->can('teach', Course::class)->group(function () {
    Route::apiResource('courses', CourseController::class);
    Route::apiResource('courses.lessons', LessonController::class)->scoped();
    Route::apiResource('courses.lessons.resources', ResourceController::class)->scoped();
});
```

### server/tests/Feature/Lesson/ResourceTest.php

```php
<?php

namespace Tests\Feature\Lesson;

use App\Models\Category;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\Resource;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ResourceTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_create_show_replace_patch_and_delete_a_resource(): void
    {
        $instructor = $this->instructor();
        $lesson = $this->lesson($instructor);
        $this->actingAs($instructor, 'web');
        $url = $this->url($lesson);
        $response = $this->postJson($url, [...$this->body(), 'id' => 999])->assertCreated()
            ->assertJsonPath('data.lesson_id', $lesson->id)->assertJsonPath('data.title', 'Lesson Notes')
            ->assertJsonMissingPath('data.lesson')->assertJsonMissingPath('data.course');
        $id = $response->json('data.id');
        $this->assertNotSame(999, $id);
        $response->assertHeader('Location', route('instructor.courses.lessons.resources.show', [$lesson->course, $lesson, $id]));
        $this->getJson($url.'/'.$id)->assertOk()->assertJsonStructure([
            'data' => ['id', 'lesson_id', 'title', 'file_url', 'created_at', 'updated_at'],
        ]);
        $this->putJson($url.'/'.$id, ['title' => 'Updated Notes', 'file_url' => 'https://example.com/updated.pdf'])
            ->assertOk()->assertJsonPath('data.file_url', 'https://example.com/updated.pdf');
        $this->patchJson($url.'/'.$id, ['title' => 'Renamed Notes'])->assertOk()
            ->assertJsonPath('data.title', 'Renamed Notes')->assertJsonPath('data.file_url', 'https://example.com/updated.pdf');
        $this->deleteJson($url.'/'.$id)->assertNoContent();
        $this->assertDatabaseMissing('resources', ['id' => $id]);
        $this->assertDatabaseHas('lessons', ['id' => $lesson->id, 'deleted_at' => null]);
        $this->getJson($url.'/'.$id)->assertNotFound();
        $this->deleteJson($url.'/'.$id)->assertNotFound();
        $this->getJson($url)->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_binding_rejects_wrong_course_and_wrong_lesson_even_for_admins(): void
    {
        $instructor = $this->instructor();
        $first = $this->lesson($instructor);
        $second = $first->course->lessons()->create(['title' => 'Second Lesson', 'position' => 2]);
        $otherCourseLesson = $this->lesson($instructor);
        $resource = $this->resource($first);

        foreach ([$instructor, User::factory()->create(['role' => 'admin'])] as $user) {
            $this->app['auth']->forgetGuards();
            $this->actingAs($user, 'web');
            $wrongLesson = $this->url($second, $user->role).'/'.$resource->id;
            $wrongCourse = '/api/'.$user->role.'/courses/'.$otherCourseLesson->course_id.'/lessons/'.$first->id.'/resources';
            $this->getJson($wrongCourse)->assertNotFound();
            $this->postJson($wrongCourse, $this->body())->assertNotFound();
            foreach (['GET', 'PUT', 'PATCH', 'DELETE'] as $method) {
                $this->json($method, $wrongLesson, $this->body())->assertNotFound();
                $this->json($method, $wrongCourse.'/'.$resource->id, $this->body())->assertNotFound();
            }
        }
        $this->assertSame('Lesson Notes', $resource->fresh()->title);
    }

    public function test_instructors_cannot_manage_resources_in_another_instructors_course(): void
    {
        $lesson = $this->lesson($this->instructor());
        $resource = $this->resource($lesson);
        $this->actingAs($this->instructor(), 'web');
        foreach ($this->actions($lesson, $resource) as [$method, $url]) {
            $this->json($method, $url, $this->body())->assertForbidden();
        }
        $this->assertDatabaseCount('resources', 1);
    }

    public function test_instructor_writes_follow_course_state_but_owner_reads_remain_available(): void
    {
        $instructor = $this->instructor();
        $lesson = $this->lesson($instructor);
        $resource = $this->resource($lesson);
        $course = $lesson->course;
        $url = $this->url($lesson);
        $this->actingAs($instructor, 'web');

        foreach (['pending_review', 'published', 'archived'] as $status) {
            $course->update(['status' => $status]);
            $this->getJson($url)->assertOk();
            $this->getJson($url.'/'.$resource->id)->assertOk();
            $this->postJson($url, $this->body())->assertForbidden();
            foreach (['PUT', 'PATCH', 'DELETE'] as $method) {
                $this->json($method, $url.'/'.$resource->id, $this->body())->assertForbidden();
            }
        }
        $course->update(['status' => 'rejected']);
        $this->patchJson($url.'/'.$resource->id, ['title' => 'Corrected'])->assertOk();
        $this->postJson($url, $this->body())->assertCreated();
    }

    public function test_admin_can_manage_resources_in_a_published_course(): void
    {
        $lesson = $this->lesson($this->instructor());
        $lesson->course->update(['status' => 'published']);
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web');
        $url = $this->url($lesson, 'admin');
        $response = $this->postJson($url, $this->body())->assertCreated();
        $id = $response->json('data.id');
        $response->assertHeader('Location', route('admin.courses.lessons.resources.show', [$lesson->course, $lesson, $id]));
        $this->getJson($url)->assertOk()->assertJsonCount(1, 'data');
        $this->getJson($url.'/'.$id)->assertOk();
        $this->patchJson($url.'/'.$id, ['title' => 'Admin Update'])->assertOk();
        $this->deleteJson($url.'/'.$id)->assertNoContent();
        $this->assertSame('published', $lesson->course->fresh()->status);
    }

    public function test_title_and_http_links_are_validated_for_create_and_full_or_partial_updates(): void
    {
        $instructor = $this->instructor();
        $lesson = $this->lesson($instructor);
        $this->actingAs($instructor, 'web');
        $url = $this->url($lesson);
        $this->postJson($url, [])->assertUnprocessable()->assertJsonValidationErrors(['title', 'file_url']);
        foreach (['notes.pdf', '/storage/notes.pdf', 'ftp://example.com/notes.pdf', 'javascript:alert(1)',
            'file:///private/notes.pdf', 'data:text/plain,hello', 'not-a-url'] as $fileUrl) {
            $this->postJson($url, ['title' => 'Invalid Link', 'file_url' => $fileUrl])
                ->assertUnprocessable()->assertJsonValidationErrors('file_url');
        }
        $this->postJson($url, ['title' => str_repeat('a', 256), 'file_url' => 'https://example.com/'.str_repeat('a', 2048)])
            ->assertUnprocessable()->assertJsonValidationErrors(['title', 'file_url']);
        $response = $this->postJson($url, ['title' => 'Public Link', 'file_url' => 'http://example.com/notes.pdf?version=1'])
            ->assertCreated()->assertJsonPath('data.file_url', 'http://example.com/notes.pdf?version=1');
        $id = $response->json('data.id');
        $this->putJson($url.'/'.$id, ['title' => 'Incomplete'])->assertUnprocessable()->assertJsonValidationErrors('file_url');
        $this->patchJson($url.'/'.$id, ['title' => null, 'file_url' => null])
            ->assertUnprocessable()->assertJsonValidationErrors(['title', 'file_url']);
    }

    public function test_parent_ids_and_timestamps_cannot_be_overwritten(): void
    {
        $instructor = $this->instructor();
        $lesson = $this->lesson($instructor);
        $resource = $this->resource($lesson);
        $this->actingAs($instructor, 'web');
        $url = $this->url($lesson);
        $this->postJson($url, [...$this->body(), 'lesson_id' => $lesson->id, 'course_id' => $lesson->course_id,
            'created_at' => now()->toISOString(), 'updated_at' => now()->toISOString()])->assertUnprocessable()
            ->assertJsonValidationErrors(['lesson_id', 'course_id', 'created_at', 'updated_at']);
        $this->patchJson($url.'/'.$resource->id, ['lesson_id' => 999])->assertUnprocessable()->assertJsonValidationErrors('lesson_id');
        $this->patchJson($url.'/'.$resource->id, ['lesson_id' => null, 'course_id' => null, 'id' => 999])
            ->assertOk()->assertJsonPath('data.id', $resource->id)->assertJsonPath('data.lesson_id', $lesson->id);
    }

    public function test_index_is_paginated_scoped_and_stably_ordered(): void
    {
        $instructor = $this->instructor();
        $lesson = $this->lesson($instructor);
        $first = $this->resource($lesson);
        $second = $this->resource($lesson);
        $this->resource($this->lesson($instructor));
        $this->actingAs($instructor, 'web');
        $url = $this->url($lesson);
        $this->getJson($url)->assertOk()->assertJsonCount(2, 'data')->assertJsonPath('data.0.id', $first->id)
            ->assertJsonPath('meta.total', 2)->assertJsonPath('meta.per_page', 15);
        $this->getJson($url.'?per_page=1&page=2')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $second->id);
        $this->getJson($url.'?per_page=101&page=0')->assertUnprocessable()->assertJsonValidationErrors(['page', 'per_page']);
    }

    public function test_guests_students_unapproved_and_suspended_accounts_are_blocked(): void
    {
        $lesson = $this->lesson($this->instructor());
        $resource = $this->resource($lesson);
        foreach ($this->actions($lesson, $resource) as [$method, $url]) {
            $this->json($method, $url, $this->body())->assertUnauthorized();
        }
        foreach ([User::factory()->create(), $this->instructor('pending'), $this->instructor('rejected'),
            User::factory()->create(['role' => 'instructor']),
            User::factory()->create(['role' => 'instructor', 'status' => 'suspended'])] as $user) {
            $this->app['auth']->forgetGuards();
            $this->actingAs($user, 'web');
            foreach ($this->actions($lesson, $resource) as [$method, $url]) {
                $this->json($method, $url, $this->body())->assertForbidden();
            }
        }
        $this->app['auth']->forgetGuards();
        $this->actingAs(User::factory()->create(['role' => 'admin', 'status' => 'suspended']), 'web');
        foreach ($this->actions($lesson, $resource, 'admin') as [$method, $url]) {
            $this->json($method, $url, $this->body())->assertForbidden();
        }
    }

    public function test_instructors_cannot_use_admin_resource_routes(): void
    {
        $instructor = $this->instructor();
        $lesson = $this->lesson($instructor);
        $resource = $this->resource($lesson);
        $this->actingAs($instructor, 'web');
        foreach ($this->actions($lesson, $resource, 'admin') as [$method, $url]) {
            $this->json($method, $url, $this->body())->assertForbidden();
        }
    }

    public function test_deleted_parents_hide_resources_without_deleting_them(): void
    {
        $lesson = $this->lesson($this->instructor());
        $resource = $this->resource($lesson);
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web');
        $course = $lesson->course;
        foreach ([$lesson, $course] as $parent) {
            $parent->delete();
            foreach ($this->actions($lesson, $resource, 'admin') as [$method, $url]) {
                $this->json($method, $url, $this->body())->assertNotFound();
            }
            $this->assertDatabaseHas('resources', ['id' => $resource->id]);
            $parent->restore();
        }
        $this->getJson($this->url($lesson, 'admin').'/99999')->assertNotFound();
        $this->getJson('/api/admin/courses/99999/lessons/'.$lesson->id.'/resources')->assertNotFound();
        $this->getJson('/api/admin/courses/'.$course->id.'/lessons/99999/resources')->assertNotFound();
    }

    public function test_deleting_one_resource_preserves_other_lesson_records(): void
    {
        $instructor = $this->instructor();
        $lesson = $this->lesson($instructor);
        $resource = $this->resource($lesson);
        $other = $this->resource($lesson);
        $task = $lesson->tasks()->create(['title' => 'Assignment', 'type' => 'assignment']);
        $student = User::factory()->create();
        $enrollment = $lesson->course->enrollments()->create(['student_id' => $student->id]);
        $progress = $enrollment->lessonProgress()->create(['lesson_id' => $lesson->id]);
        $this->actingAs($instructor, 'web')->deleteJson($this->url($lesson).'/'.$resource->id)->assertNoContent();
        $this->assertDatabaseMissing('resources', ['id' => $resource->id]);
        $this->assertNotNull($other->fresh());
        $this->assertNotNull($task->fresh());
        $this->assertNotNull($progress->fresh());
        $this->assertFalse($lesson->fresh()->trashed());
    }

    public function test_stateful_resource_writes_require_csrf(): void
    {
        $this->app['env'] = 'local';
        $instructor = $this->instructor();
        $lesson = $this->lesson($instructor);
        $this->actingAs($instructor, 'web')->withHeader('Origin', 'http://localhost:5173');
        $this->withSession(['_token' => 'known-csrf'])->postJson($this->url($lesson), $this->body())->assertStatus(419);
        $this->withSession(['_token' => 'known-csrf'])->withHeader('X-CSRF-TOKEN', 'known-csrf')
            ->postJson($this->url($lesson), $this->body())->assertCreated();
    }

    private function instructor(string $approval = 'approved'): User
    {
        $user = User::factory()->create(['role' => 'instructor']);
        $user->instructorProfile()->create(['approval_status' => $approval]);

        return $user;
    }

    private function lesson(User $instructor): Lesson
    {
        $category = Category::firstOrCreate(['slug' => 'development'], ['name' => 'Development']);
        $course = $instructor->courses()->create(['category_id' => $category->id, 'title' => 'Laravel Basics',
            'slug' => 'course-'.Course::withTrashed()->count(), 'description' => 'Learn Laravel.']);

        return $course->lessons()->create(['title' => 'Introduction', 'position' => 1]);
    }

    private function resource(Lesson $lesson): Resource
    {
        return $lesson->resources()->create($this->body());
    }

    private function body(): array
    {
        return ['title' => 'Lesson Notes', 'file_url' => 'https://example.com/notes.pdf'];
    }

    private function url(Lesson $lesson, string $role = 'instructor'): string
    {
        return '/api/'.$role.'/courses/'.$lesson->course_id.'/lessons/'.$lesson->id.'/resources';
    }

    private function actions(Lesson $lesson, Resource $resource, string $role = 'instructor'): array
    {
        $url = $this->url($lesson, $role);

        return [['GET', $url], ['POST', $url], ['GET', $url.'/'.$resource->id], ['PUT', $url.'/'.$resource->id],
            ['PATCH', $url.'/'.$resource->id], ['DELETE', $url.'/'.$resource->id]];
    }
}
```
