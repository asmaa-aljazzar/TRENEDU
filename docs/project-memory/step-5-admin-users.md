# Admin user management API

Active admins can list accounts, inspect a user, and suspend or reactivate an account. The existing user status, login checks, and account middleware enforce suspension.

## Commands

Run from `server` with the PHP executable configured for this checkout. The scaffold files already exist. The feature uses the existing users, sessions and Sanctum token tables.

```powershell
rtk proxy php artisan make:policy UserPolicy --model=User
rtk proxy php artisan make:controller Admin/UserManagementController
rtk proxy php artisan make:request Admin/IndexUserRequest
rtk proxy php artisan make:request Admin/UpdateUserStatusRequest
rtk proxy php artisan make:resource Admin/ManagedUserResource
rtk proxy php artisan make:test Admin/UserManagementTest
rtk proxy php artisan route:list --path=admin/users
rtk proxy php artisan test --filter=UserManagementTest
```

## Files

| File under `server` | Purpose |
| --- | --- |
| `app/Policies/UserPolicy.php` | Limits user management to active admins. |
| `app/Http/Requests/Admin/IndexUserRequest.php` | Validates role, status, search, and pagination. |
| `app/Http/Requests/Admin/UpdateUserStatusRequest.php` | Validates the new status and rejects changes to protected account fields. |
| `app/Http/Resources/Admin/ManagedUserResource.php` | Returns explicit safe account fields and an instructor profile summary on detail responses. |
| `app/Http/Controllers/Admin/UserManagementController.php` | Queries accounts and applies locked status changes and credential revocation. |
| `routes/api/admin.php` | Registers the admin endpoints within the existing authentication and admin middleware. |
| `tests/Feature/Admin/UserManagementTest.php` | Covers authorization, search, credential revocation, and reactivation. |

## Behavior

- The list includes nondeleted students, instructors, and admins. Combine `role`, `status`, and `search` to narrow it. Search matches a case-insensitive substring in the name or email. The punctuation characters `%` and `_` are matched literally. Results are ordered by ID, with 15 rows by default and a maximum of 100 per page.
- An active admin can change another admin's status. Self-suspension returns `409`. A status change locks the two accounts and checks the acting admin again, so two admins trying to suspend each other cannot both succeed.
- Suspension blocks new logins and requests through active-account middleware. It clears the remember-me token and deletes Sanctum personal access tokens. With the project's database session driver, it also deletes the target user's stored browser sessions. Alternate session drivers retain their stored sessions and still enforce the active-account middleware while the account is suspended.
- Reactivation clears stale credentials from older suspensions and permits a fresh login with the normal student email-verification requirement. Repeated writes with the existing status return `200` without changing the stored timestamp. Account status changes keep related course, enrollment, and payment records.

## Routes

| Method | URL | Success |
| --- | --- | --- |
| GET | `/api/admin/users` | Search and filter paginated accounts, `200` |
| GET | `/api/admin/users/{user}` | View account detail, `200` |
| PATCH | `/api/admin/users/{user}/status` | Suspend or reactivate an account, `200` |

## API testing examples

Use `http://localhost:8000` and an active admin account. Initialize Sanctum with `GET /sanctum/csrf-cookie` and `POST /login`, then keep the session cookies. Send `Accept: application/json` and `Origin: http://localhost:5173` with these calls. For PATCH, send `Content-Type: application/json` and `X-XSRF-TOKEN` with the URL-decoded CSRF cookie. [Project authentication guide](step-4-authentication.md)

### List users

`GET /api/admin/users?role=student&status=active&search=rana&per_page=15&page=1` has no body. Expect `200` with matching accounts under `data[]` and pagination under `links` and `meta`. Each filter is optional.

### View details

`GET /api/admin/users/12` has no body. Expect `200` with the user resource.

```json
{
  "data": {
    "id": 12,
    "name": "Rana Example",
    "email": "rana@example.com",
    "role": "student",
    "status": "active",
    "avatar": null,
    "locale": "en",
    "email_verified_at": "2026-12-17T12:00:00.000000Z",
    "requires_email_verification": false,
    "created_at": "2026-12-17T11:00:00.000000Z",
    "updated_at": "2026-12-17T12:00:00.000000Z"
  }
}
```

An instructor detail includes `instructor_profile` with `id`, `headline`, and `approval_status`, or null if the instructor has no profile.

### Suspend or reactivate

Send `PATCH /api/admin/users/12/status` as the admin.

```json
{"status":"suspended"}
```

Expect `200` and the detail resource above with `data.status=suspended`. In a separate session, attempts to sign in as that user fail. Send the following body to the same URL to reactivate.

```json
{"status":"active"}
```

Expect `200` with `data.status=active`. Sign in again to check normal access. With database sessions, an existing session cookie from before the suspension can also be checked and should receive `401` once its stored session is deleted.

| HTTP status | Example |
| --- | --- |
| 401 | Call an endpoint without an authenticated session. |
| 403 | Call as a student, instructor, or suspended admin with a still-authenticated session. |
| 404 | Use an unknown or deleted account ID. |
| 409 | Try to suspend the signed-in admin's own account. |
| 419 | Send a browser write without a valid CSRF token. |
| 422 | Send an unsupported status or role filter, invalid pagination, or a protected field such as `email` or `role` in a status update. |

## Full code

These snapshots contain the implementation, route wiring, and focused tests.

### `server/app/Policies/UserPolicy.php`

```php
<?php

namespace App\Policies;

use App\Models\User;

class UserPolicy
{
    public function manage(User $user): bool
    {
        return $user->role === 'admin' && $user->status === 'active';
    }
}
```

### `server/app/Http/Requests/Admin/IndexUserRequest.php`

```php
<?php

namespace App\Http\Requests\Admin;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IndexUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('manage', User::class);
    }

    public function rules(): array
    {
        return [
            'search' => ['sometimes', 'required', 'string', 'max:100'],
            'role' => ['sometimes', 'required', Rule::in(['student', 'instructor', 'admin'])],
            'status' => ['sometimes', 'required', Rule::in(['active', 'suspended'])],
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
        ];
    }
}
```

### `server/app/Http/Requests/Admin/UpdateUserStatusRequest.php`

```php
<?php

namespace App\Http\Requests\Admin;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateUserStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('manage', User::class);
    }

    public function rules(): array
    {
        return [
            'status' => ['required', Rule::in(['active', 'suspended'])],
            'id' => ['missing'],
            'user_id' => ['missing'],
            'name' => ['missing'],
            'email' => ['missing'],
            'role' => ['missing'],
            'password' => ['missing'],
            'email_verified_at' => ['missing'],
            'remember_token' => ['missing'],
            'deleted_at' => ['missing'],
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

### `server/app/Http/Controllers/Admin/UserManagementController.php`

```php
<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\IndexUserRequest;
use App\Http\Requests\Admin\UpdateUserStatusRequest;
use App\Http\Resources\Admin\ManagedUserResource;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;

class UserManagementController extends Controller
{
    public function index(IndexUserRequest $request): AnonymousResourceCollection
    {
        $users = User::query()->orderBy('id');
        foreach ($request->safe()->only(['role', 'status']) as $field => $value) {
            $users->where($field, $value);
        }

        $search = $request->validated('search');
        if ($search !== null) {
            $pattern = '%'.strtr(Str::lower($search), ['!' => '!!', '%' => '!%', '_' => '!_']).'%';
            $users->where(fn (Builder $query) => $query->whereRaw("LOWER(name) LIKE ? ESCAPE '!'", [$pattern])
                ->orWhereRaw("LOWER(email) LIKE ? ESCAPE '!'", [$pattern]));
        }

        return ManagedUserResource::collection(
            $users->paginate($request->integer('per_page', 15))->withQueryString()
        );
    }

    public function show(User $user): ManagedUserResource
    {
        Gate::authorize('manage', User::class);

        return $this->detail($user);
    }

    public function updateStatus(UpdateUserStatusRequest $request, User $user): ManagedUserResource
    {
        $adminId = $request->user()->id;
        $status = $request->validated('status');
        abort_if($adminId === $user->id && $status === 'suspended', 409, 'You cannot suspend your own account.');

        $updated = DB::transaction(function () use ($adminId, $user, $status): User {
            // Lock both accounts in the same order and recheck the actor before writing.
            $locked = User::query()->whereKey([$adminId, $user->id])->orderBy('id')->lockForUpdate()->get()->keyBy('id');
            $admin = $locked->get($adminId);
            $target = $locked->get($user->id);

            abort_unless($admin instanceof User, 403);
            Gate::forUser($admin)->authorize('manage', User::class);
            abort_unless($target instanceof User, 404);

            if ($target->status === $status) {
                return $target;
            }

            $target->status = $status;
            $target->setRememberToken(null);
            $target->tokens()->delete();

            if (config('session.driver') === 'database') {
                DB::connection(config('session.connection'))->table(config('session.table'))
                    ->where('user_id', $target->id)->delete();
            }
            $target->save();

            return $target;
        }, 3);

        return $this->detail($updated);
    }

    private function detail(User $user): ManagedUserResource
    {
        if ($user->role === 'instructor') {
            $user->load('instructorProfile:id,user_id,headline,approval_status');
        }

        return new ManagedUserResource($user);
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

Route::prefix('admin')->name('admin.')->middleware('admin')->group(function () {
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

### `server/tests/Feature/Admin/UserManagementTest.php`

```php
<?php

namespace Tests\Feature\Admin;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class UserManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_only_active_admins_can_list_read_and_change_accounts(): void
    {
        $student = User::factory()->create();
        $other = User::factory()->create();
        $url = "/api/admin/users/{$student->id}";
        $this->getJson('/api/admin/users')->assertUnauthorized();
        $this->getJson($url)->assertUnauthorized();
        $this->patchJson("$url/status", ['status' => 'suspended'])->assertUnauthorized();

        foreach ([$other, User::factory()->create(['role' => 'instructor']),
            User::factory()->create(['role' => 'admin', 'status' => 'suspended'])] as $caller) {
            $this->signInAs($caller)->getJson('/api/admin/users')->assertForbidden();
            $this->getJson($url)->assertForbidden();
            $this->patchJson("$url/status", ['status' => 'suspended'])->assertForbidden();
        }

        $this->assertSame('active', $student->fresh()->status);
    }

    public function test_admin_can_filter_and_paginate_users_without_exposing_credentials(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $match = User::factory()->create(['name' => 'Rana_Test', 'status' => 'suspended']);
        User::factory()->create(['name' => 'RanaXTest', 'status' => 'suspended']);
        User::factory()->create(['name' => 'Rana_Test active']);
        User::factory()->create(['name' => 'Rana_Test instructor', 'role' => 'instructor', 'status' => 'suspended']);
        $deleted = User::factory()->create(['name' => 'Rana_Test deleted', 'status' => 'suspended']);
        $deleted->delete();

        $this->signInAs($admin)->getJson('/api/admin/users?search=rana_test&role=student&status=suspended&per_page=1')
            ->assertOk()->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.id', $match->id)
            ->assertJsonMissingPath('data.0.password')->assertJsonMissingPath('data.0.remember_token');
        $this->getJson('/api/admin/users?search='.urlencode($match->email))->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/admin/users?role=guest&status=locked&page=0&per_page=101')
            ->assertUnprocessable()->assertJsonValidationErrors(['role', 'status', 'page', 'per_page']);
        $this->getJson("/api/admin/users/{$deleted->id}")->assertNotFound();
        $this->patchJson("/api/admin/users/{$deleted->id}/status", ['status' => 'active'])->assertNotFound();

        $instructor = User::factory()->create(['role' => 'instructor']);
        $profile = $instructor->instructorProfile()->create(['headline' => 'Laravel instructor', 'approval_status' => 'approved']);
        $this->getJson("/api/admin/users/{$instructor->id}")->assertOk()
            ->assertJsonPath('data.instructor_profile.id', $profile->id)
            ->assertJsonPath('data.instructor_profile.approval_status', 'approved')
            ->assertJsonMissingPath('data.password');
    }

    public function test_suspension_revokes_tokens_and_database_sessions_and_reactivation_allows_login(): void
    {
        config(['session.driver' => 'database']);
        $admin = User::factory()->create(['role' => 'admin']);
        $student = User::factory()->create(['password' => 'valid-test-password', 'remember_token' => 'saved-remember-token']);
        $token = $student->createToken('test-device')->plainTextToken;
        $adminToken = $admin->createToken('admin-device')->accessToken;
        DB::table(config('session.table'))->insert([
            ['id' => 'old-student-session', 'user_id' => $student->id, 'payload' => '', 'last_activity' => time()],
            ['id' => 'other-admin-session', 'user_id' => $admin->id, 'payload' => '', 'last_activity' => time()],
        ]);

        $url = "/api/admin/users/{$student->id}/status";
        $this->signInAs($admin)->patchJson($url, ['status' => 'suspended'])->assertOk()
            ->assertJsonPath('data.status', 'suspended');
        $this->assertDatabaseMissing('sessions', ['id' => 'old-student-session']);
        $this->assertDatabaseHas('sessions', ['id' => 'other-admin-session']);
        $this->assertDatabaseHas('personal_access_tokens', ['id' => $adminToken->id]);
        $this->assertSame(0, $student->tokens()->count());
        $this->assertNull($student->fresh()->remember_token);

        $this->app['auth']->forgetGuards();
        $this->app['auth']->shouldUse('web');
        $credentials = ['email' => $student->email, 'password' => 'valid-test-password'];
        $this->postJson('/login', $credentials)->assertUnprocessable()->assertJsonValidationErrors('email');
        $legacyToken = $student->createToken('legacy-token')->accessToken;
        $this->signInAs($admin)->patchJson($url, ['status' => 'active'])->assertOk()->assertJsonPath('data.status', 'active');
        $this->assertDatabaseMissing('personal_access_tokens', ['id' => $legacyToken->id]);

        $this->app['auth']->forgetGuards();
        $this->getJson('/api/user', ['Authorization' => 'Bearer '.$token])->assertUnauthorized();
        $this->app['auth']->forgetGuards();
        $this->app['auth']->shouldUse('web');
        $this->postJson('/login', $credentials)->assertOk()->assertJsonPath('data.id', $student->id);
    }

    public function test_admin_cannot_suspend_self_or_change_protected_fields(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $otherAdmin = User::factory()->create(['role' => 'admin']);
        $url = "/api/admin/users/{$otherAdmin->id}/status";
        $this->signInAs($admin)->patchJson("/api/admin/users/{$admin->id}/status", ['status' => 'suspended'])
            ->assertConflict();
        $this->patchJson($url, ['status' => 'disabled', 'role' => 'student', 'email' => null])
            ->assertUnprocessable()->assertJsonValidationErrors(['status', 'role', 'email']);
        $this->assertSame('active', $otherAdmin->fresh()->status);
        $this->patchJson($url, ['status' => 'suspended'])->assertOk()
            ->assertJsonPath('data.status', 'suspended')->assertJsonPath('data.role', 'admin');
        $stamp = $otherAdmin->fresh()->updated_at;
        $this->travel(1)->hours();
        $this->patchJson($url, ['status' => 'suspended'])->assertOk();
        $this->assertTrue($stamp->equalTo($otherAdmin->fresh()->updated_at));
        $this->assertSame('active', $admin->fresh()->status);
    }

    private function signInAs(User $user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->actingAs($user, 'web');
    }
}
```
