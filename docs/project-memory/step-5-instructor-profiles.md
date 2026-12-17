# Instructor profiles and admin approval API

Instructors manage their own profile. Admins review profiles and set approval status. The existing teaching policy uses this status to grant course management access.

## Commands

Run from `server` with the PHP version used by the checkout. The scaffold files already exist. Apply the migration to add a nullable rejection reason.

```powershell
rtk proxy php artisan make:migration add_rejection_reason_to_instructor_profiles
rtk proxy php artisan make:policy InstructorProfilePolicy --model=InstructorProfile
rtk proxy php artisan make:controller Instructor/InstructorProfileController
rtk proxy php artisan make:controller Admin/InstructorProfileReviewController
rtk proxy php artisan make:request InstructorProfile/UpdateInstructorProfileRequest
rtk proxy php artisan make:request InstructorProfile/IndexInstructorProfileRequest
rtk proxy php artisan make:request InstructorProfile/DecideInstructorProfileRequest
rtk proxy php artisan make:resource InstructorProfile/InstructorProfileResource
rtk proxy php artisan make:test InstructorProfile/InstructorProfileTest
rtk proxy php artisan migrate
rtk proxy php artisan route:list --path=profile
rtk proxy php artisan test --filter=InstructorProfileTest
```

## Files

| File under `server` | Purpose |
| --- | --- |
| `database/migrations/2026_12_17_000017_add_rejection_reason_to_instructor_profiles.php` | Stores the reason shown to rejected instructors. |
| `app/Policies/InstructorProfilePolicy.php` | Authorizes self-service and admin review. |
| `app/Http/Requests/InstructorProfile/UpdateInstructorProfileRequest.php` | Validates profile content and rejects ownership and approval fields. |
| `app/Http/Requests/InstructorProfile/IndexInstructorProfileRequest.php` | Validates admin status filters and pagination. |
| `app/Http/Requests/InstructorProfile/DecideInstructorProfileRequest.php` | Validates approval actions and the rejection reason. |
| `app/Http/Resources/InstructorProfile/InstructorProfileResource.php` | Returns profile data with extra reviewer and account details for admins. |
| `app/Http/Controllers/Instructor/InstructorProfileController.php` | Shows, edits, and resubmits the signed-in instructor's profile. |
| `app/Http/Controllers/Admin/InstructorProfileReviewController.php` | Lists profiles and applies approval decisions. |
| `app/Http/Requests/Admin/StoreInstructorRequest.php`, `app/Http/Controllers/Admin/InstructorController.php` | Support the optional pending invitation flow. |
| `routes/api/instructor.php`, `routes/api/admin.php` | Register role-specific endpoints. |
| `tests/Feature/InstructorProfile/InstructorProfileTest.php` | Covers invitation, isolation, validation, and teaching access. |

## Behavior

- Active instructors can edit their own headline, bio and HTTP or HTTPS portfolio URL, including while pending or rejected. JSON `null` clears an editable field. Profile edits preserve the current approval status.
- Admin invitations default to approved. Pass `requires_approval: true` to invite a pending instructor instead. Both send the existing password setup email.
- Admins can set `approved`, `rejected`, or `pending`. Approval records the deciding admin and timestamp. Repeating approval preserves both. Rejecting requires a reason and clears the approval details. Returning to pending clears the approval details and reason.
- A rejected instructor can edit and resubmit. Resubmission moves the profile to pending and clears the reason. A repeat while pending returns the pending profile. An approved instructor receives `409` when trying to resubmit.
- The admin queue excludes deleted instructor accounts. Account status and approval are separate. The existing teaching policy requires an active account and an approved profile.

## Routes

| Method | URL | Success |
| --- | --- | --- |
| POST | `/api/admin/instructors` | Existing invitation route with optional approval review, `201` |
| GET | `/api/instructor/profile` | Own profile, `200` |
| PATCH | `/api/instructor/profile` | Update own profile, `200` |
| POST | `/api/instructor/profile/submit` | Resubmit to pending review, `200` |
| GET | `/api/admin/instructor-profiles` | Paginated profile list, `200` |
| GET | `/api/admin/instructor-profiles/{instructor_profile}` | Profile detail, `200` |
| PATCH | `/api/admin/instructor-profiles/{instructor_profile}/approval` | Update approval status, `200` |

## API testing

Use `http://localhost:8000` and a separate Sanctum session for each role. Call `GET /sanctum/csrf-cookie` and `POST /login` and retain the cookies. Send `Accept: application/json` and `Origin: http://localhost:5173` on every request. For writes also send `Content-Type: application/json` and `X-XSRF-TOKEN` with the URL-decoded CSRF cookie value. [Authentication guide](step-4-authentication.md)

### Invite and edit

As an admin, send `POST /api/admin/instructors` with the following body.

```json
{"name":"Rana Example","email":"rana@example.com","requires_approval":true}
```

Expect `201` with the invited user, a profile ID under `data.profile.id`, `data.profile.approval_status=pending`, and null approval metadata. The instructor sets a password through the existing invitation email.

As that instructor, send `PATCH /api/instructor/profile` with the following body.

```json
{"headline":"Laravel developer and mentor","bio":"I teach REST API development.","portfolio_url":"https://example.com/work"}
```

Expect `200` with the resource shown below. `GET /api/instructor/profile` has no body and returns the same fields.

```json
{"data":{"id":12,"user_id":8,"headline":"Laravel developer and mentor","bio":"I teach REST API development.","portfolio_url":"https://example.com/work","approval_status":"pending","approved_at":null,"rejection_reason":null}}
```

### Review and decide

`GET /api/admin/instructor-profiles?approval_status=pending&per_page=15&page=1` has no body. Expect `200` with profiles under `data[]` and pagination under `links` and `meta`. Omit `approval_status` for all statuses. `GET /api/admin/instructor-profiles/12` has no body and returns one profile under `data`. Admin responses add `approved_by` and an `instructor` object with `name`, `email`, and account `status`.

Send `PATCH /api/admin/instructor-profiles/12/approval` with one of the following bodies.

```json
{"approval_status":"approved"}
```

```json
{"approval_status":"rejected","rejection_reason":"Please include a link to your portfolio."}
```

```json
{"approval_status":"pending"}
```

Each returns `200` with the updated admin profile resource. Check the new `data.approval_status` and approval metadata. An approved profile has `approved_by` and `approved_at` set. A rejected profile has the reason and null approval metadata.

### Resubmit

As a rejected instructor, edit the profile and then send `POST /api/instructor/profile/submit` with `{}`. Expect `200` with `data.approval_status=pending` and `data.rejection_reason=null`. The profile appears under the pending admin filter.

| HTTP status | Example |
| --- | --- |
| 401 | Missing login. |
| 403 | Instructor tries to decide approval or a student tries to edit a profile. |
| 404 | Missing profile or a profile for a deleted instructor. |
| 409 | Already approved instructor tries to resubmit. |
| 419 | Session write with a missing or invalid CSRF token. |
| 422 | Invalid portfolio URL, protected input, invalid filter, or rejection without a reason. |

## Full code

The snapshots below contain the implementation, route wiring and focused tests.

### `server/database/migrations/2026_12_17_000017_add_rejection_reason_to_instructor_profiles.php`

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::table('instructor_profiles', function (Blueprint $table) {
            $table->text('rejection_reason')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('instructor_profiles', function (Blueprint $table) {
            $table->dropColumn('rejection_reason');
        });
    }
};
```

### `server/app/Policies/InstructorProfilePolicy.php`

```php
<?php

namespace App\Policies;

use App\Models\User;

class InstructorProfilePolicy
{
    public function manageOwn(User $user): bool
    {
        return $user->role === 'instructor' && $user->status === 'active';
    }

    public function review(User $user): bool
    {
        return $user->role === 'admin' && $user->status === 'active';
    }
}
```

### `server/app/Http/Requests/InstructorProfile/UpdateInstructorProfileRequest.php`

```php
<?php

namespace App\Http\Requests\InstructorProfile;

use App\Models\InstructorProfile;
use Illuminate\Foundation\Http\FormRequest;

class UpdateInstructorProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('manageOwn', InstructorProfile::class);
    }

    public function rules(): array
    {
        return [
            'headline' => ['sometimes', 'nullable', 'string', 'max:255'],
            'bio' => ['sometimes', 'nullable', 'string', 'max:10000'],
            'portfolio_url' => ['sometimes', 'nullable', 'url:http,https', 'max:2048'],
            'id' => ['missing'],
            'user_id' => ['missing'],
            'name' => ['missing'],
            'email' => ['missing'],
            'password' => ['missing'],
            'role' => ['missing'],
            'status' => ['missing'],
            'approval_status' => ['missing'],
            'approved_by' => ['missing'],
            'approved_at' => ['missing'],
            'rejection_reason' => ['missing'],
        ];
    }
}
```

### `server/app/Http/Requests/InstructorProfile/IndexInstructorProfileRequest.php`

```php
<?php

namespace App\Http\Requests\InstructorProfile;

use App\Models\InstructorProfile;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IndexInstructorProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('review', InstructorProfile::class);
    }

    public function rules(): array
    {
        return [
            'approval_status' => ['sometimes', 'required', Rule::in(['pending', 'approved', 'rejected'])],
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
        ];
    }
}
```

### `server/app/Http/Requests/InstructorProfile/DecideInstructorProfileRequest.php`

```php
<?php

namespace App\Http\Requests\InstructorProfile;

use App\Models\InstructorProfile;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DecideInstructorProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('review', InstructorProfile::class);
    }

    public function rules(): array
    {
        return [
            'approval_status' => ['required', Rule::in(['pending', 'approved', 'rejected'])],
            'rejection_reason' => ['required_if:approval_status,rejected', 'prohibited_unless:approval_status,rejected', 'nullable', 'string', 'max:2000'],
            'approved_by' => ['missing'],
            'approved_at' => ['missing'],
            'user_id' => ['missing'],
            'headline' => ['missing'],
            'bio' => ['missing'],
            'portfolio_url' => ['missing'],
        ];
    }
}
```

### `server/app/Http/Resources/InstructorProfile/InstructorProfileResource.php`

```php
<?php

namespace App\Http\Resources\InstructorProfile;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class InstructorProfileResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'headline' => $this->headline,
            'bio' => $this->bio,
            'portfolio_url' => $this->portfolio_url,
            'approval_status' => $this->approval_status,
            'approved_at' => $this->approved_at?->toISOString(),
            'rejection_reason' => $this->rejection_reason,
            $this->mergeWhen($request->routeIs('admin.*'), fn () => [
                'approved_by' => $this->approved_by,
                'instructor' => $this->whenLoaded('user', fn () => [
                    'name' => $this->user->name,
                    'email' => $this->user->email,
                    'status' => $this->user->status,
                ]),
            ]),
        ];
    }
}
```

### `server/app/Http/Controllers/Instructor/InstructorProfileController.php`

```php
<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Http\Requests\InstructorProfile\UpdateInstructorProfileRequest;
use App\Http\Resources\InstructorProfile\InstructorProfileResource;
use App\Models\InstructorProfile;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class InstructorProfileController extends Controller
{
    public function show(Request $request): InstructorProfileResource
    {
        Gate::authorize('manageOwn', InstructorProfile::class);

        return new InstructorProfileResource($request->user()->instructorProfile()->firstOrFail());
    }

    public function update(UpdateInstructorProfileRequest $request): InstructorProfileResource
    {
        $profile = $request->user()->instructorProfile()->firstOrFail();
        $profile->update($request->validated());

        return new InstructorProfileResource($profile->refresh());
    }

    public function submit(Request $request): InstructorProfileResource
    {
        Gate::authorize('manageOwn', InstructorProfile::class);

        $profile = DB::transaction(function () use ($request): InstructorProfile {
            $profile = $request->user()->instructorProfile()->lockForUpdate()->firstOrFail();
            abort_if($profile->approval_status === 'approved', 409, 'This profile is already approved.');

            if ($profile->approval_status === 'rejected') {
                $profile->approval_status = 'pending';
                $profile->rejection_reason = null;
                $profile->save();
            }

            return $profile;
        });

        return new InstructorProfileResource($profile);
    }
}
```

### `server/app/Http/Controllers/Admin/InstructorProfileReviewController.php`

```php
<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\InstructorProfile\DecideInstructorProfileRequest;
use App\Http\Requests\InstructorProfile\IndexInstructorProfileRequest;
use App\Http\Resources\InstructorProfile\InstructorProfileResource;
use App\Models\InstructorProfile;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class InstructorProfileReviewController extends Controller
{
    public function index(IndexInstructorProfileRequest $request): AnonymousResourceCollection
    {
        $profiles = $this->profiles()->with('user')->orderBy('id');
        if ($request->validated('approval_status') !== null) {
            $profiles->where('approval_status', $request->validated('approval_status'));
        }

        return InstructorProfileResource::collection(
            $profiles->paginate($request->integer('per_page', 15))->withQueryString()
        );
    }

    public function show(InstructorProfile $instructorProfile): InstructorProfileResource
    {
        Gate::authorize('review', InstructorProfile::class);

        return new InstructorProfileResource($this->profiles()->with('user')->findOrFail($instructorProfile->id));
    }

    public function decide(DecideInstructorProfileRequest $request, InstructorProfile $instructorProfile): InstructorProfileResource
    {
        $profile = DB::transaction(function () use ($request, $instructorProfile): InstructorProfile {
            $profile = $this->profiles()->lockForUpdate()->findOrFail($instructorProfile->id);
            $status = $request->validated('approval_status');

            if ($status === 'approved') {
                if ($profile->approval_status !== 'approved' || $profile->approved_at === null) {
                    $profile->approved_by = $request->user()->id;
                    $profile->approved_at = now();
                }
            } else {
                $profile->approved_by = null;
                $profile->approved_at = null;
            }

            $profile->approval_status = $status;
            $profile->rejection_reason = $status === 'rejected' ? $request->validated('rejection_reason') : null;
            $profile->save();

            return $profile->load('user');
        });

        return new InstructorProfileResource($profile);
    }

    private function profiles(): Builder
    {
        return InstructorProfile::query()
            ->whereHas('user', fn (Builder $user) => $user->where('role', 'instructor')->whereNull('users.deleted_at'));
    }
}
```

### `server/app/Http/Requests/Admin/StoreInstructorRequest.php`

```php
<?php

namespace App\Http\Requests\Admin;

use App\Http\Requests\Auth\EmailRequest;

class StoreInstructorRequest extends EmailRequest
{
    public function authorize(): bool
    {
        return $this->user()?->role === 'admin';
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => [...parent::rules()['email'], 'unique:users,email'],
            'locale' => ['sometimes', 'in:en,ar'],
            'headline' => ['nullable', 'string', 'max:255'],
            'bio' => ['nullable', 'string', 'max:10000'],
            'portfolio_url' => ['nullable', 'url:http,https', 'max:2048'],
            'requires_approval' => ['sometimes', 'boolean'],
            'password' => ['prohibited'],
            'role' => ['prohibited'],
            'status' => ['prohibited'],
            'email_verified_at' => ['prohibited'],
            'approval_status' => ['prohibited'],
            'approved_by' => ['prohibited'],
            'approved_at' => ['missing'],
            'rejection_reason' => ['missing'],
        ];
    }
}
```

### `server/app/Http/Controllers/Admin/InstructorController.php`

```php
<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreInstructorRequest;
use App\Http\Resources\Admin\InstructorResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use RuntimeException;

class InstructorController extends Controller
{
    public function store(StoreInstructorRequest $request): JsonResponse
    {
        $user = DB::transaction(function () use ($request): User {
            $user = new User($request->safe()->only(['name', 'email', 'locale']));
            $user->password = Str::random(64);
            $user->role = 'instructor';
            $user->status = 'active';
            $user->save();

            $requiresApproval = $request->boolean('requires_approval');
            $user->instructorProfile()->create([
                ...$request->safe()->only(['headline', 'bio', 'portfolio_url']),
                'approval_status' => $requiresApproval ? 'pending' : 'approved',
                'approved_by' => $requiresApproval ? null : $request->user()->id,
                'approved_at' => $requiresApproval ? null : now(),
            ]);

            if (Password::sendResetLink(['email' => $user->email]) !== Password::RESET_LINK_SENT) {
                throw new RuntimeException('Unable to create the instructor password setup link.');
            }

            return $user;
        });

        return (new InstructorResource($user->fresh()->load('instructorProfile')))->additional([
            'message' => 'Instructor created. A password setup email has been queued.',
        ])->response()->setStatusCode(201);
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

Route::prefix('instructor')->name('instructor.')->group(function () {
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

### `server/routes/api/admin.php`

```php
<?php

use App\Http\Controllers\Admin\InstructorController;
use App\Http\Controllers\Admin\InstructorProfileReviewController;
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

### `server/tests/Feature/InstructorProfile/InstructorProfileTest.php`

```php
<?php

namespace Tests\Feature\InstructorProfile;

use App\Models\User;
use App\Notifications\Auth\InstructorPasswordSetup;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class InstructorProfileTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_invite_a_pending_instructor_and_password_setup_still_works(): void
    {
        Notification::fake();
        $admin = User::factory()->create(['role' => 'admin']);
        $this->signInAs($admin)->postJson('/api/admin/instructors', [
            'name' => 'Instructor',
            'email' => 'pending@example.com',
            'headline' => 'Backend developer',
            'requires_approval' => true,
        ])->assertCreated()
            ->assertJsonPath('data.profile.approval_status', 'pending')
            ->assertJsonPath('data.profile.approved_by', null)
            ->assertJsonPath('data.profile.approved_at', null);

        $instructor = User::query()->where('email', 'pending@example.com')->sole();
        Notification::assertSentTo($instructor, InstructorPasswordSetup::class);
        $this->signInAs($instructor)->getJson('/api/instructor/profile')->assertOk()
            ->assertJsonPath('data.approval_status', 'pending');
        $this->getJson('/api/instructor/courses')->assertForbidden();
    }

    public function test_instructors_can_edit_only_their_own_profile_content(): void
    {
        $owner = $this->instructor(['headline' => 'Before', 'portfolio_url' => 'https://example.com/old']);
        $other = $this->instructor(['headline' => 'Other']);
        $url = '/api/instructor/profile';
        $this->getJson($url)->assertUnauthorized();
        $this->signInAs(User::factory()->create())->getJson($url)->assertForbidden();
        $this->signInAs(User::factory()->create(['role' => 'admin']))->getJson($url)->assertForbidden();

        $this->signInAs($owner)->patchJson($url, [
            'user_id' => $other->id,
            'approval_status' => 'approved',
            'approved_by' => null,
            'portfolio_url' => 'ftp://example.com/profile',
        ])->assertUnprocessable()->assertJsonValidationErrors(['user_id', 'approval_status', 'approved_by', 'portfolio_url']);

        $this->patchJson($url, ['headline' => 'After', 'portfolio_url' => null])->assertOk()
            ->assertJsonPath('data.headline', 'After')->assertJsonPath('data.portfolio_url', null)
            ->assertJsonPath('data.approval_status', 'pending')
            ->assertJsonMissingPath('data.approved_by')->assertJsonMissingPath('data.instructor');
        $this->assertSame('Other', $other->instructorProfile()->sole()->headline);
    }

    public function test_approval_rejection_and_resubmission_control_teaching_access(): void
    {
        $owner = $this->instructor();
        $profile = $owner->instructorProfile()->sole();
        $admin = User::factory()->create(['role' => 'admin']);
        $secondAdmin = User::factory()->create(['role' => 'admin']);
        $url = "/api/admin/instructor-profiles/{$profile->id}/approval";

        $this->signInAs($owner)->patchJson($url, ['approval_status' => 'approved'])->assertForbidden();
        $this->signInAs($admin)->patchJson($url, ['approval_status' => 'rejected'])
            ->assertUnprocessable()->assertJsonValidationErrors('rejection_reason');
        $response = $this->patchJson($url, ['approval_status' => 'approved'])->assertOk()
            ->assertJsonPath('data.approval_status', 'approved')->assertJsonPath('data.approved_by', $admin->id);
        $this->assertNotNull($response->json('data.approved_at'));
        $this->travel(1)->hours();
        $this->signInAs($secondAdmin)->patchJson($url, ['approval_status' => 'approved'])
            ->assertOk()->assertJsonPath('data.approved_by', $admin->id)
            ->assertJsonPath('data.approved_at', $response->json('data.approved_at'));

        $this->signInAs($owner)->getJson('/api/instructor/courses')->assertOk();
        $this->patchJson('/api/instructor/profile', ['headline' => 'Updated after approval'])
            ->assertOk()->assertJsonPath('data.approval_status', 'approved');
        $this->postJson('/api/instructor/profile/submit')->assertConflict();

        $reason = 'Add a portfolio with a working link.';
        $this->signInAs($admin)->patchJson($url, ['approval_status' => 'rejected', 'rejection_reason' => $reason])
            ->assertOk()->assertJsonPath('data.rejection_reason', $reason)
            ->assertJsonPath('data.approved_by', null)->assertJsonPath('data.approved_at', null);

        $this->signInAs($owner)->getJson('/api/instructor/courses')->assertForbidden();
        $this->getJson('/api/instructor/profile')->assertOk()->assertJsonPath('data.rejection_reason', $reason);
        $this->patchJson('/api/instructor/profile', ['portfolio_url' => 'https://example.com/portfolio'])->assertOk()
            ->assertJsonPath('data.approval_status', 'rejected');
        $this->postJson('/api/instructor/profile/submit')->assertOk()
            ->assertJsonPath('data.approval_status', 'pending')->assertJsonPath('data.rejection_reason', null);
        $this->postJson('/api/instructor/profile/submit')->assertOk()->assertJsonPath('data.approval_status', 'pending');

        $this->signInAs($secondAdmin)->patchJson($url, ['approval_status' => 'approved'])->assertOk()
            ->assertJsonPath('data.approved_by', $secondAdmin->id);
        $this->patchJson($url, ['approval_status' => 'pending'])->assertOk()
            ->assertJsonPath('data.approval_status', 'pending')->assertJsonPath('data.approved_at', null);
    }

    public function test_admin_queue_filters_profiles_and_excludes_deleted_instructors(): void
    {
        $pending = $this->instructor();
        $approved = $this->instructor(['approval_status' => 'approved']);
        $deleted = $this->instructor();
        $deletedId = $deleted->instructorProfile()->sole()->id;
        $deleted->delete();
        $url = '/api/admin/instructor-profiles';

        $this->signInAs($approved)->getJson($url)->assertForbidden();
        $this->signInAs(User::factory()->create(['role' => 'admin']))->getJson("$url?approval_status=pending&per_page=1")
            ->assertOk()->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.user_id', $pending->id);
        $this->getJson("$url?approval_status=invalid")->assertUnprocessable()->assertJsonValidationErrors('approval_status');
        $this->getJson($url.'/'.$approved->instructorProfile()->sole()->id)->assertOk()
            ->assertJsonPath('data.instructor.email', $approved->email)->assertJsonPath('data.approval_status', 'approved');
        $this->getJson("$url/$deletedId")->assertNotFound();
        $this->patchJson("$url/$deletedId/approval", ['approval_status' => 'approved'])->assertNotFound();
    }

    private function instructor(array $attributes = []): User
    {
        $instructor = User::factory()->create(['role' => 'instructor']);
        $instructor->instructorProfile()->create($attributes + ['approval_status' => 'pending']);

        return $instructor;
    }

    private function signInAs(User $user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->actingAs($user, 'web');
    }
}
```
