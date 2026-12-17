# Step 5: courses CRUD API

This is the course-management API for approved instructors and admins. It does not expose a student/public catalog. It reuses the existing Course model, soft deletion, and schema; no new migrations or packages are needed.

## Commands and file paths

Equivalent Artisan commands from `server` (files are already implemented):

```powershell
php artisan make:controller Course/CourseController --api
php artisan make:request Course/IndexCourseRequest
php artisan make:request Course/StoreCourseRequest
php artisan make:request Course/UpdateCourseRequest
php artisan make:resource Course/CourseResource
php artisan make:policy CoursePolicy --model=Course
php artisan make:test Course/CourseTest
php artisan route:list --path=courses
```

Use PHP 8.4.1+ for the dependencies installed in this checkout. The system-default PHP remains 8.3; the existing Wamp PHP 8.4.15 command is shown under verification below. Route files are added/edited directly.

| Path relative to server | Explanation |
| --- | --- |
| app/Http/Controllers/Course/CourseController.php | Shared domain controller: scoped pagination, creation, retrieval, updates, and soft deletion. |
| app/Http/Requests/Course/IndexCourseRequest.php | Authorizes listing and validates pagination/status/category filters. |
| app/Http/Requests/Course/StoreCourseRequest.php | Validates content and admin-selected instructor eligibility; derives instructor ownership for instructor requests. |
| app/Http/Requests/Course/UpdateCourseRequest.php | Validates full/partial updates and permitted workflow states; validates instructor eligibility before publication. |
| app/Http/Resources/Course/CourseResource.php | Explicit course response with minimal nested category/instructor data. |
| app/Policies/CoursePolicy.php | Active/approved instructor checks, ownership, admin access, and editable states. Laravel automatically discovers this conventional policy/model pairing. |
| routes/api/instructor.php | Instructor prefix with a teach policy check. |
| routes/api/admin.php | Adds course apiResource routes inside the existing admin group. |
| routes/api.php | Includes the instructor route file under existing auth:sanctum, active, verified middleware. |
| tests/Feature/Course/CourseTest.php | Course integration tests. |
| tests/Postman/TRENEDU-courses.postman_collection.json | Requests for instructor CRUD, review submission, and admin moderation. |

The controller, requests, and resource are grouped by the Course domain because both roles share them. There is one implementation of validation and response formatting. Instructor/admin routes and the policy enforce the role-specific differences.

## Authorization and workflow defaults

| Operation | Approved instructor | Active admin |
| --- | --- | --- |
| List | Own nondeleted courses only | All nondeleted courses |
| Show | Own course in any nondeleted state | Any nondeleted course |
| Create | Own draft; instructor_id comes from session | Draft for an explicitly chosen active, approved instructor |
| Update content | Own draft or rejected course | Any nondeleted course |
| Submit for review | PATCH own draft/rejected course with status=pending_review | Can set any supported status |
| Publish/reject/archive | Not allowed | Allowed; publication requires an active, approved, nondeleted instructor owner |
| Delete | Own draft/rejected course only | Any nondeleted course |

Instructors with missing, pending, or rejected profiles cannot use the instructor API. Suspended accounts are blocked by existing active middleware and the policy. Students cannot manage courses. Admins use the admin prefix; the instructor prefix specifically requires an approved instructor account.

Creation always produces draft, even for admins; supplying status during creation is rejected. Instructor updates can set draft or pending_review, but cannot edit an already pending_review, published, or archived course. A rejected course remains rejected after content-only changes unless the instructor explicitly sets draft or pending_review. Admins can move a course back to draft/rejected to allow revisions. Submission and moderation are implemented through the standard PATCH endpoint rather than extra action routes. Admins may publish directly from draft after reviewing it; there is no required lesson-count rule in this CRUD step.

The owner is immutable through both update APIs. This avoids changing attribution for existing purchases. published_at and ai_review_note are server-controlled and cannot be supplied by either role. First publication sets published_at automatically; later status/content changes retain that original timestamp for history. Status determines current publication state. AI review generation is not part of this step. The response includes ai_review_note for admins only.

DELETE sets status=archived and soft-deletes the row inside a transaction. It preserves orders, enrollments, lessons, reviews, and historical relationships. Ordinary list/show/update/delete calls no longer find it; repeated deletion returns 404. There are no restore or permanent-delete endpoints yet. An instructor's deletion privilege depends on course state, not on deleting purchase history. Future student lesson/catalog APIs must also check parent visibility and enrollment access; soft deleting a course does not recursively soft-delete its lessons.

Updates and deletes lock the course row and recheck authorization after acquiring the lock. Database foreign keys and the unique slug index remain final constraints. MySQL concurrency behavior has not been exercised by the SQLite tests.

## Validation defaults

- Required on create: category_id (existing category), title (up to 255 characters), slug (unique), description (up to 10,000 characters).
- Slug uses lowercase ASCII letters/numbers separated by single hyphens, maximum 255 characters. Supply it explicitly. It remains unique across soft-deleted records. Unchanged slugs are valid during updates.
- language defaults to en and accepts codes such as en, ar, fr, or en-US (two/three lowercase letters with optional uppercase two-letter region).
- level defaults to beginner; allowed values: beginner, intermediate, advanced, all_levels.
- price defaults to 0; accepts nonnegative amounts with up to two decimal places and at most 9999999999.99. Zero is a free course. Responses use decimal strings such as "19.95".
- Currency is USD for this initial API. Other currencies require a later billing decision and configuration; they are rejected here.
- intro_youtube_id is optional/nullable and accepts an 11-character YouTube video ID, not a URL.
- Admin create requires instructor_id referencing an active, nondeleted user with role=instructor and an approved instructor profile. Instructor create must omit instructor_id.
- PUT requires all eight nonnullable content fields: category_id, title, slug, description, language, level, price, currency. intro_youtube_id and status remain optional. PATCH validates only supplied fields; supplied null/empty nonnullable fields are invalid. An empty PATCH is a no-op where editing is permitted.
- Unknown body fields are discarded by validated(); IDs, timestamps, and unrelated attributes are not copied from arbitrary request input.
- Index supports page (positive integer), per_page (1-100, default 15), optional status, and optional category_id. Results sort by ID ascending, with Laravel data/links/meta pagination. Filtering never bypasses ownership.

Category reads currently remain admin-only, as implemented in the previous step. For testing, get category_id from an admin-created category. A future instructor form can use a separately authorized category lookup endpoint when that frontend feature is added.

## Routes

Base URL: `http://localhost:8000`.

| Method | Instructor URL | Admin URL | Action / success |
| --- | --- | --- | --- |
| GET | /api/instructor/courses | /api/admin/courses | index / 200 |
| POST | /api/instructor/courses | /api/admin/courses | store / 201 |
| GET | /api/instructor/courses/{course} | /api/admin/courses/{course} | show / 200 |
| PUT or PATCH | /api/instructor/courses/{course} | /api/admin/courses/{course} | update / 200 |
| DELETE | /api/instructor/courses/{course} | /api/admin/courses/{course} | destroy / 204 |

Routes use numeric IDs with implicit model binding, not slugs. Missing and soft-deleted courses return 404. Existing courses owned by another instructor return 403.

## Testing setup and headers

Use [the authentication guide](step-4-authentication.md) to start the API and complete the admin-created instructor's password setup. Create a category through [the category API](step-5-categories.md). Log in as an approved instructor for instructor requests or as admin for admin requests, preserving the session cookie. Log out and fetch fresh CSRF cookies when switching users.

All requests send:

```http
Accept: application/json
Origin: http://localhost:5173
```

POST/PUT/PATCH/DELETE also need `X-XSRF-TOKEN` containing the URL-decoded XSRF-TOKEN cookie from GET `/sanctum/csrf-cookie`, plus the session cookie. JSON bodies send `Content-Type: application/json`. React will use credentials/cookies; no bearer token is issued.

Import [the course Postman collection](../../server/tests/Postman/TRENEDU-courses.postman_collection.json) for prepared examples. Set category_id, instructor credentials, and admin credentials locally. The collection captures course_id after creation. It has not been executed using Postman CLI; Laravel tests provide automated verification. Do not run all requests blindly: review submission locks instructor editing, so do content changes first and switch to the admin session for moderation/deletion.

### Create as instructor

**POST** `/api/instructor/courses`

```json
{"category_id":1,"title":"Laravel Basics","slug":"laravel-basics","description":"Learn Laravel step by step.","language":"en","level":"beginner","price":"19.95","currency":"USD","intro_youtube_id":"dQw4w9WgXcQ"}
```

Expected **201**, with Location pointing to `/api/instructor/courses/1`. Example response (actual IDs/times vary):

```json
{"data":{"id":1,"instructor_id":2,"category_id":1,"title":"Laravel Basics","slug":"laravel-basics","description":"Learn Laravel step by step.","language":"en","level":"beginner","price":"19.95","currency":"USD","intro_youtube_id":"dQw4w9WgXcQ","status":"draft","published_at":null,"category":{"id":1,"name":"Development","slug":"development"},"instructor":{"id":2,"name":"New Instructor"},"created_at":"2026-12-17T12:00:00.000000Z","updated_at":"2026-12-17T12:00:00.000000Z"}}
```

### Create as admin

**POST** `/api/admin/courses`, using the same body plus `"instructor_id":2` for an active approved instructor. Expected **201**, status=draft, Location using the admin show URL. The admin response includes `"ai_review_note":null` in addition to the same resource fields. Supplying role/status/publication timestamps does not override server defaults.

### List

**GET** `/api/instructor/courses?per_page=15&page=1&status=draft&category_id=1` (no body).

Expected **200**, data is an array of the course resources shown above, with links and meta. Important pagination fields for one result are meta.current_page=1, meta.per_page=15, meta.total=1. Empty matches return data=[] and total=0. The admin equivalent `/api/admin/courses` lists all instructors' nondeleted courses with the same optional filters.

### Show

**GET** `/api/instructor/courses/1` (no body).

Expected **200**, `{"data":{...}}` containing the complete course resource shown in the create response. Use `/api/admin/courses/1` as admin. Instructor identity is limited to id/name; email/password and quiz/lesson content are not embedded.

### Full update

**PUT** `/api/instructor/courses/1`

```json
{"category_id":1,"title":"Laravel Backend Basics","slug":"laravel-basics","description":"Build a REST API with Laravel.","language":"en","level":"beginner","price":"24.95","currency":"USD","intro_youtube_id":null}
```

Expected **200**, the full resource with updated title/description/price, the same ID/owner, and a new updated_at. published_at remains null until an admin publishes. Omitting a required PUT content field returns 422.

### Partial update

**PATCH** `/api/instructor/courses/1`

```json
{"title":"Updated Course Title","price":"29.95"}
```

Expected **200**, the full resource with those two changes; other content stays unchanged. Instructor PATCH/PUT is allowed only for an owned draft/rejected course. Published/pending_review/archived content changes return 403.

### Submit for review

**PATCH** `/api/instructor/courses/1`

```json
{"status":"pending_review"}
```

Expected **200**, the full resource with status=pending_review and published_at=null for a never-published course. Further instructor updates/deletion return 403 until an admin returns it to draft/rejected.

### Admin publishes or requests revisions

**PATCH** `/api/admin/courses/1`

```json
{"status":"published"}
```

Expected **200**, full resource with status=published and published_at set to the first publication time. Instructor ownership is checked for current approval/active state before publishing. To request revisions, send `{"status":"rejected"}` instead; the owner can then edit/resubmit. Admin-supported statuses are draft, pending_review, published, rejected, archived.

### Delete

**DELETE** `/api/instructor/courses/1` (no body; only an owned draft/rejected course), or **DELETE** `/api/admin/courses/1` as admin for any state.

Expected **204**, empty body. The row remains stored with status=archived and deleted_at set. Lists and subsequent show calls omit it / return 404. Purchase and learning history remain intact. A status-only PATCH to archived hides nothing from management queries; DELETE additionally sets deleted_at.

### Errors

Guests get 401; students, unapproved/suspended instructors, cross-owner access, and forbidden state edits get 403. Missing/soft-deleted courses get 404. Missing/stale CSRF state on writes returns 419.

Invalid content/owner/category/status or a duplicate slug returns 422, for example:

```json
{"message":"The slug has already been taken.","errors":{"slug":["The slug has already been taken."]}}
```

Error text can vary by locale; APP_DEBUG=true may add local diagnostic fields.

## Verification

Course tests cover CRUD, ownership isolation, scoped/filterable pagination, approval and account states, instructor/admin route separation, draft/review/publication rules, admin-selected instructor eligibility, first-publication timestamps, server-controlled fields, full/partial update validation, price precision/range, slug reservation, CSRF, missing courses, and preserved order/enrollment/lesson history after deletion.

Run from `server` with the installed PHP 8.4 runtime:

```powershell
& 'C:\wamp64\bin\php\php8.4.15\php.exe' -n -d extension_dir=C:\wamp64\bin\php\php8.4.15\ext -d extension=pdo_sqlite -d extension=mbstring -d extension=openssl -d extension=fileinfo vendor/phpunit/phpunit/phpunit tests/Feature/Course/CourseTest.php
```

Tests use isolated SQLite in memory. Live MySQL execution/concurrency, actual browser/Postman operation, and any public/student catalog remain outside this verification. No application database was migrated.

## Full code

Complete implementation, policy, route wiring, and tests follow. Paths are relative to the repository root.

### server/app/Policies/CoursePolicy.php

```php
<?php

namespace App\Policies;

use App\Models\Course;
use App\Models\User;

class CoursePolicy
{
    public function teach(User $user): bool
    {
        return $user->status === 'active'
            && $user->role === 'instructor'
            && $user->instructorProfile()->where('approval_status', 'approved')->exists();
    }

    public function viewAny(User $user): bool
    {
        return $this->isAdmin($user) || $this->teach($user);
    }

    public function view(User $user, Course $course): bool
    {
        return $this->isAdmin($user) || ($this->teach($user) && $course->instructor_id === $user->id);
    }

    public function create(User $user): bool
    {
        return $this->viewAny($user);
    }

    public function update(User $user, Course $course): bool
    {
        return $this->isAdmin($user) || ($this->teach($user)
            && $course->instructor_id === $user->id
            && in_array($course->status, ['draft', 'rejected'], true));
    }

    public function delete(User $user, Course $course): bool
    {
        return $this->update($user, $course);
    }

    private function isAdmin(User $user): bool
    {
        return $user->status === 'active' && $user->role === 'admin';
    }
}
```

### server/app/Http/Requests/Course/IndexCourseRequest.php

```php
<?php

namespace App\Http\Requests\Course;

use App\Models\Course;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IndexCourseRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('viewAny', Course::class);
    }

    public function rules(): array
    {
        return [
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'status' => ['sometimes', Rule::in(['draft', 'pending_review', 'published', 'rejected', 'archived'])],
            'category_id' => ['sometimes', 'integer', 'exists:categories,id'],
        ];
    }
}
```

### server/app/Http/Requests/Course/StoreCourseRequest.php

```php
<?php

namespace App\Http\Requests\Course;

use App\Models\Course;
use App\Models\InstructorProfile;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreCourseRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('create', Course::class);
    }

    public function rules(): array
    {
        return [
            ...$this->contentRules(['required'], ['sometimes', 'required']),
            'instructor_id' => $this->user()->role === 'admin'
                ? ['required', 'integer', Rule::exists('users', 'id')->where('role', 'instructor')
                    ->where('status', 'active')->whereNull('deleted_at')]
                : ['prohibited'],
            'status' => ['prohibited'],
            'published_at' => ['prohibited'],
            'ai_review_note' => ['prohibited'],
        ];
    }

    protected function contentRules(array $required, array $optional): array
    {
        return [
            'category_id' => [...$required, 'integer', 'exists:categories,id'],
            'title' => [...$required, 'string', 'max:255'],
            'slug' => [...$required, 'string', 'max:255', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                Rule::unique('courses', 'slug')->ignore($this->route('course'))],
            'description' => [...$required, 'string', 'max:10000'],
            'language' => [...$optional, 'string', 'max:10', 'regex:/^[a-z]{2,3}(?:-[A-Z]{2})?$/'],
            'level' => [...$optional, Rule::in(['beginner', 'intermediate', 'advanced', 'all_levels'])],
            'price' => [...$optional, 'numeric', 'decimal:0,2', 'min:0', 'max:9999999999.99'],
            'currency' => [...$optional, Rule::in(['USD'])],
            'intro_youtube_id' => ['sometimes', 'nullable', 'string', 'regex:/^[A-Za-z0-9_-]{11}$/'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($this->user()->role !== 'admin' || $validator->errors()->has('instructor_id')) {
                return;
            }

            $approved = InstructorProfile::query()
                ->where('user_id', $this->input('instructor_id'))
                ->where('approval_status', 'approved')->exists();

            if (! $approved) {
                $validator->errors()->add('instructor_id', 'Choose an approved instructor.');
            }
        });
    }
}
```

### server/app/Http/Requests/Course/UpdateCourseRequest.php

```php
<?php

namespace App\Http\Requests\Course;

use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateCourseRequest extends StoreCourseRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('course'));
    }

    public function rules(): array
    {
        $presence = $this->isMethod('PATCH') ? ['sometimes', 'required'] : ['required'];

        return [
            ...$this->contentRules($presence, $presence),
            'instructor_id' => ['prohibited'],
            'status' => ['sometimes', 'required', Rule::in($this->user()->role === 'admin'
                ? ['draft', 'pending_review', 'published', 'rejected', 'archived']
                : ['draft', 'pending_review'])],
            'published_at' => ['prohibited'],
            'ai_review_note' => ['prohibited'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($this->input('status') !== 'published' || $validator->errors()->has('status')) {
                return;
            }

            $instructor = $this->route('course')->instructor;
            if (! $instructor || $instructor->trashed() || $instructor->status !== 'active'
                || $instructor->role !== 'instructor'
                || ! $instructor->instructorProfile()->where('approval_status', 'approved')->exists()) {
                $validator->errors()->add('status', 'Only courses owned by an active, approved instructor can be published.');
            }
        });
    }
}
```

### server/app/Http/Resources/Course/CourseResource.php

```php
<?php

namespace App\Http\Resources\Course;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CourseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'instructor_id' => $this->instructor_id,
            'category_id' => $this->category_id,
            'title' => $this->title,
            'slug' => $this->slug,
            'description' => $this->description,
            'language' => $this->language,
            'level' => $this->level,
            'price' => $this->price,
            'currency' => $this->currency,
            'intro_youtube_id' => $this->intro_youtube_id,
            'status' => $this->status,
            'published_at' => $this->published_at?->toISOString(),
            'ai_review_note' => $this->when($request->user()->role === 'admin', $this->ai_review_note),
            'category' => $this->whenLoaded('category', fn () => [
                'id' => $this->category->id, 'name' => $this->category->name, 'slug' => $this->category->slug,
            ]),
            'instructor' => $this->whenLoaded('instructor', fn () => [
                'id' => $this->instructor->id, 'name' => $this->instructor->name,
            ]),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
```

### server/app/Http/Controllers/Course/CourseController.php

```php
<?php

namespace App\Http\Controllers\Course;

use App\Http\Controllers\Controller;
use App\Http\Requests\Course\IndexCourseRequest;
use App\Http\Requests\Course\StoreCourseRequest;
use App\Http\Requests\Course\UpdateCourseRequest;
use App\Http\Resources\Course\CourseResource;
use App\Models\Course;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class CourseController extends Controller
{
    public function index(IndexCourseRequest $request): AnonymousResourceCollection
    {
        $query = Course::query()->with(['category', 'instructor'])->orderBy('id');

        if ($request->user()->role !== 'admin') {
            $query->where('instructor_id', $request->user()->id);
        }

        foreach ($request->safe()->only(['status', 'category_id']) as $field => $value) {
            $query->where($field, $value);
        }

        return CourseResource::collection($query->paginate($request->integer('per_page', 15))->withQueryString());
    }

    public function store(StoreCourseRequest $request): JsonResponse
    {
        $course = new Course($request->validated());
        $course->instructor_id = $request->user()->role === 'admin'
            ? $request->integer('instructor_id') : $request->user()->id;
        $course->status = 'draft';
        $course->save();
        $course->refresh()->load(['category', 'instructor']);
        $route = $request->user()->role === 'admin' ? 'admin.courses.show' : 'instructor.courses.show';

        return (new CourseResource($course))->response()->setStatusCode(201)
            ->header('Location', route($route, $course));
    }

    public function show(Course $course): CourseResource
    {
        Gate::authorize('view', $course);

        return new CourseResource($course->load(['category', 'instructor']));
    }

    public function update(UpdateCourseRequest $request, Course $course): CourseResource
    {
        DB::transaction(function () use ($request, $course): void {
            $locked = Course::query()->lockForUpdate()->findOrFail($course->id);
            Gate::authorize('update', $locked);
            $locked->fill($request->validated());

            if ($locked->status === 'published' && $locked->published_at === null) {
                $locked->published_at = now();
            }

            $locked->save();
        });

        return new CourseResource($course->refresh()->load(['category', 'instructor']));
    }

    public function destroy(Course $course): Response
    {
        Gate::authorize('delete', $course);

        DB::transaction(function () use ($course): void {
            $locked = Course::query()->lockForUpdate()->findOrFail($course->id);
            Gate::authorize('delete', $locked);
            $locked->status = 'archived';
            $locked->save();
            $locked->delete();
        });

        return response()->noContent();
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

Route::prefix('admin')->name('admin.')->middleware('admin')->group(function () {
    Route::apiResource('categories', CategoryController::class);
    Route::apiResource('courses', CourseController::class);
    Route::apiResource('instructors', InstructorController::class)->only('store');
});
```

### server/routes/api/instructor.php

```php
<?php

use App\Http\Controllers\Course\CourseController;
use App\Models\Course;
use Illuminate\Support\Facades\Route;

Route::prefix('instructor')->name('instructor.')->can('teach', Course::class)->group(function () {
    Route::apiResource('courses', CourseController::class);
});
```

### server/tests/Feature/Course/CourseTest.php

```php
<?php

namespace Tests\Feature\Course;

use App\Models\Category;
use App\Models\Course;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CourseTest extends TestCase
{
    use RefreshDatabase;

    public function test_approved_instructor_can_create_show_edit_and_soft_delete_a_draft(): void
    {
        $instructor = $this->instructor();
        $this->actingAs($instructor, 'web');
        $response = $this->postJson('/api/instructor/courses', $this->body())->assertCreated()
            ->assertJsonPath('data.status', 'draft')->assertJsonPath('data.price', '0.00')
            ->assertJsonPath('data.instructor_id', $instructor->id)->assertJsonPath('data.language', 'en')
            ->assertJsonMissingPath('data.ai_review_note')->assertJsonMissingPath('data.instructor.email');
        $id = $response->json('data.id');
        $response->assertHeader('Location', route('instructor.courses.show', $id));
        $this->getJson('/api/instructor/courses/'.$id)->assertOk()->assertJsonPath('data.category.slug', 'development');
        $this->patchJson('/api/instructor/courses/'.$id, ['title' => 'Updated', 'price' => '19.95'])
            ->assertOk()->assertJsonPath('data.title', 'Updated')->assertJsonPath('data.price', '19.95');
        $this->deleteJson('/api/instructor/courses/'.$id)->assertNoContent();
        $this->assertSoftDeleted('courses', ['id' => $id, 'status' => 'archived']);
        $this->getJson('/api/instructor/courses/'.$id)->assertNotFound();
        $this->getJson('/api/instructor/courses')->assertJsonCount(0, 'data');
    }

    public function test_instructors_cannot_read_change_or_delete_someone_elses_courses(): void
    {
        $course = $this->course($this->instructor());
        $this->actingAs($this->instructor(), 'web');
        $this->getJson('/api/instructor/courses')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson('/api/instructor/courses/'.$course->id)->assertForbidden();
        $this->patchJson('/api/instructor/courses/'.$course->id, ['title' => 'Attempt'])->assertForbidden();
        $this->deleteJson('/api/instructor/courses/'.$course->id)->assertForbidden();
        $this->assertSame('Laravel Basics', $course->fresh()->title);
    }

    public function test_instructors_submit_for_review_and_cannot_modify_locked_states(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $this->actingAs($instructor, 'web');
        $this->patchJson('/api/instructor/courses/'.$course->id, ['status' => 'pending_review'])->assertOk();
        foreach (['pending_review', 'published', 'archived'] as $status) {
            $course->update(['status' => $status]);
            $this->getJson('/api/instructor/courses/'.$course->id)->assertOk();
            $this->patchJson('/api/instructor/courses/'.$course->id, ['title' => 'Attempt'])->assertForbidden();
            $this->deleteJson('/api/instructor/courses/'.$course->id)->assertForbidden();
        }
        $course->update(['status' => 'rejected']);
        $this->patchJson('/api/instructor/courses/'.$course->id, ['title' => 'Corrected', 'status' => 'draft'])
            ->assertOk()->assertJsonPath('data.status', 'draft');
        $this->patchJson('/api/instructor/courses/'.$course->id, ['status' => 'published'])
            ->assertUnprocessable()->assertJsonValidationErrors('status');
    }

    public function test_admin_can_create_for_an_approved_instructor_and_manage_all_courses(): void
    {
        $instructor = $this->instructor();
        $other = $this->course($instructor);
        $admin = User::factory()->create(['role' => 'admin']);
        $this->actingAs($admin, 'web');
        $response = $this->postJson('/api/admin/courses', [
            ...$this->body('second-course'), 'instructor_id' => $instructor->id,
        ])->assertCreated()->assertJsonPath('data.status', 'draft');
        $response->assertHeader('Location', route('admin.courses.show', $response->json('data.id')));
        $this->getJson('/api/admin/courses')->assertOk()->assertJsonCount(2, 'data');
        $this->getJson('/api/admin/courses/'.$other->id)->assertOk()->assertJsonPath('data.ai_review_note', null);
        $published = $this->patchJson('/api/admin/courses/'.$other->id, ['status' => 'published'])->assertOk();
        $firstPublished = $published->json('data.published_at');
        $this->assertNotNull($firstPublished);
        $this->travel(1)->hours();
        $this->patchJson('/api/admin/courses/'.$other->id, ['title' => 'Admin Edit'])->assertOk()
            ->assertJsonPath('data.published_at', $firstPublished);
        $this->deleteJson('/api/admin/courses/'.$other->id)->assertNoContent();
        $this->assertSoftDeleted($other);
    }

    public function test_only_active_approved_instructors_are_valid_admin_course_owners(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web');
        $this->postJson('/api/admin/courses', $this->body())->assertUnprocessable()->assertJsonValidationErrors('instructor_id');
        $pending = $this->instructor('pending');
        $suspended = $this->instructor();
        $suspended->update(['name' => 'Suspended']);
        $suspended->status = 'suspended';
        $suspended->save();
        $deleted = $this->instructor();
        $deleted->delete();
        foreach ([$pending, $suspended, $deleted, User::factory()->create()] as $owner) {
            $this->postJson('/api/admin/courses', [...$this->body(), 'instructor_id' => $owner->id])
                ->assertUnprocessable()->assertJsonValidationErrors('instructor_id');
        }
        $this->assertDatabaseCount('courses', 0);
    }

    public function test_admin_cannot_publish_a_course_whose_instructor_is_no_longer_eligible(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web');
        $instructor->instructorProfile->update(['approval_status' => 'rejected']);
        $this->patchJson('/api/admin/courses/'.$course->id, ['status' => 'published'])
            ->assertUnprocessable()->assertJsonValidationErrors('status');
        $this->assertSame('draft', $course->fresh()->status);
    }

    public function test_guests_students_unapproved_and_suspended_instructors_cannot_manage_courses(): void
    {
        $course = $this->course($this->instructor());
        $actions = [['GET', '/api/instructor/courses'], ['POST', '/api/instructor/courses'],
            ['GET', '/api/instructor/courses/'.$course->id], ['PUT', '/api/instructor/courses/'.$course->id],
            ['PATCH', '/api/instructor/courses/'.$course->id], ['DELETE', '/api/instructor/courses/'.$course->id]];
        foreach ($actions as [$method, $url]) {
            $this->json($method, $url)->assertUnauthorized();
        }
        $suspended = $this->instructor();
        $suspended->status = 'suspended';
        $suspended->save();
        foreach ([User::factory()->create(), $this->instructor('pending'), $this->instructor('rejected'),
            User::factory()->create(['role' => 'instructor']), $suspended] as $user) {
            $this->app['auth']->forgetGuards();
            $this->actingAs($user, 'web');
            foreach ($actions as [$method, $url]) {
                $this->json($method, $url, $this->body())->assertForbidden();
            }
        }
    }

    public function test_instructors_cannot_use_admin_routes_and_admins_use_the_admin_prefix(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $this->actingAs($instructor, 'web');
        foreach (['GET', 'POST'] as $method) {
            $this->json($method, '/api/admin/courses', $this->body())->assertForbidden();
        }
        foreach (['GET', 'PUT', 'PATCH', 'DELETE'] as $method) {
            $this->json($method, '/api/admin/courses/'.$course->id, $this->body())->assertForbidden();
        }
        $this->app['auth']->forgetGuards();
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web')->getJson('/api/instructor/courses')->assertForbidden();
    }

    public function test_validation_rejects_invalid_content_and_protects_workflow_and_owner_fields(): void
    {
        $instructor = $this->instructor();
        $this->actingAs($instructor, 'web');
        $this->postJson('/api/instructor/courses', [])->assertUnprocessable()
            ->assertJsonValidationErrors(['category_id', 'title', 'slug', 'description']);
        $this->postJson('/api/instructor/courses', [
            ...$this->body(), 'category_id' => 99999, 'slug' => 'Bad Slug', 'language' => 'invalid-language',
            'level' => 'expert', 'price' => '-1', 'currency' => 'XYZ', 'intro_youtube_id' => 'https://youtube.com/example',
            'instructor_id' => $instructor->id, 'status' => 'published', 'published_at' => now()->toISOString(),
            'ai_review_note' => 'approved',
        ])->assertUnprocessable()->assertJsonValidationErrors(['category_id', 'slug', 'language', 'level',
            'price', 'currency', 'intro_youtube_id', 'instructor_id', 'status', 'published_at', 'ai_review_note']);
        $course = $this->course($instructor);
        $this->patchJson('/api/instructor/courses/'.$course->id, ['price' => '1.234'])
            ->assertUnprocessable()->assertJsonValidationErrors('price');
        $this->patchJson('/api/instructor/courses/'.$course->id, ['price' => '10000000000'])
            ->assertUnprocessable()->assertJsonValidationErrors('price');
        $this->patchJson('/api/instructor/courses/'.$course->id, ['instructor_id' => $instructor->id])
            ->assertUnprocessable()->assertJsonValidationErrors('instructor_id');
        $this->putJson('/api/instructor/courses/'.$course->id, ['title' => 'Incomplete'])
            ->assertUnprocessable()->assertJsonValidationErrors(['category_id', 'slug', 'description', 'language', 'level', 'price', 'currency']);
    }

    public function test_put_partial_update_unique_slug_and_archived_slug_reservation(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $this->actingAs($instructor, 'web');
        $body = [...$this->body(), 'language' => 'ar', 'level' => 'all_levels', 'price' => '20.00', 'currency' => 'USD',
            'intro_youtube_id' => 'dQw4w9WgXcQ'];
        $this->putJson('/api/instructor/courses/'.$course->id, $body)->assertOk()->assertJsonPath('data.price', '20.00');
        $this->patchJson('/api/instructor/courses/'.$course->id, ['intro_youtube_id' => null])->assertOk()
            ->assertJsonPath('data.intro_youtube_id', null)->assertJsonPath('data.language', 'ar');
        $this->postJson('/api/instructor/courses', $this->body())->assertUnprocessable()->assertJsonValidationErrors('slug');
        $course->delete();
        $this->postJson('/api/instructor/courses', $this->body())->assertUnprocessable()->assertJsonValidationErrors('slug');
    }

    public function test_lists_are_scoped_paginated_and_filtered_without_leaking_other_instructors(): void
    {
        $instructor = $this->instructor();
        $draft = $this->course($instructor);
        $published = $this->course($instructor, 'published');
        $published->update(['status' => 'published']);
        $this->course($this->instructor(), 'someone-elses-course');
        $this->actingAs($instructor, 'web');
        $this->getJson('/api/instructor/courses?per_page=1&page=1')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $draft->id)->assertJsonPath('meta.total', 2);
        $this->getJson('/api/instructor/courses?status=published&category_id='.$published->category_id)
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $published->id);
        $this->getJson('/api/instructor/courses?per_page=101&page=0&status=invalid')->assertUnprocessable()
            ->assertJsonValidationErrors(['per_page', 'page', 'status']);
    }

    public function test_soft_deletion_preserves_enrollments_orders_and_lesson_history(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $student = User::factory()->create();
        $order = $course->orders()->create(['student_id' => $student->id, 'amount' => 10,
            'platform_fee' => 2, 'instructor_earning' => 8, 'status' => 'completed']);
        $enrollment = $course->enrollments()->create(['student_id' => $student->id, 'order_id' => $order->id]);
        $lesson = $course->lessons()->create(['title' => 'Lesson', 'position' => 1]);
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web')
            ->deleteJson('/api/admin/courses/'.$course->id)->assertNoContent();
        $this->assertTrue($order->fresh()->course->trashed());
        $this->assertTrue($enrollment->fresh()->course->trashed());
        $this->assertNotNull($lesson->fresh());
    }

    public function test_missing_courses_return_not_found(): void
    {
        $this->actingAs($this->instructor(), 'web');
        foreach (['GET', 'PUT', 'PATCH', 'DELETE'] as $method) {
            $this->json($method, '/api/instructor/courses/99999', [])->assertNotFound();
        }
    }

    public function test_stateful_course_writes_require_csrf(): void
    {
        $this->app['env'] = 'local';
        $this->actingAs($this->instructor(), 'web')->withHeader('Origin', 'http://localhost:5173');
        $body = $this->body();
        $this->withSession(['_token' => 'known-csrf'])->postJson('/api/instructor/courses', $body)->assertStatus(419);
        $this->withSession(['_token' => 'known-csrf'])->withHeader('X-CSRF-TOKEN', 'known-csrf')
            ->postJson('/api/instructor/courses', $body)->assertCreated();
    }

    private function instructor(string $approval = 'approved'): User
    {
        $user = User::factory()->create(['role' => 'instructor']);
        $user->instructorProfile()->create(['approval_status' => $approval]);

        return $user;
    }

    private function body(string $slug = 'laravel-basics'): array
    {
        $category = Category::firstOrCreate(['slug' => 'development'], ['name' => 'Development']);

        return ['category_id' => $category->id, 'title' => 'Laravel Basics', 'slug' => $slug, 'description' => 'Learn Laravel.'];
    }

    private function course(User $instructor, string $slug = 'laravel-basics'): Course
    {
        return Course::create([...$this->body($slug), 'instructor_id' => $instructor->id])->refresh();
    }
}
```
