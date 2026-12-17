# Step 5: categories CRUD API

All category actions require an authenticated, active admin. Routes reuse the existing auth:sanctum, active, verified, and admin middleware. The verified middleware applies to students only; admins do not need student email verification. No public category endpoints are introduced in this step.

## Commands and files

Equivalent Artisan scaffolding commands from `server` (files are already implemented):

```powershell
php artisan make:controller Admin/CategoryController --api
php artisan make:request Admin/IndexCategoryRequest
php artisan make:request Admin/StoreCategoryRequest
php artisan make:request Admin/UpdateCategoryRequest
php artisan make:resource Admin/CategoryResource
php artisan make:test Admin/CategoryTest
php artisan route:list --path=api/admin/categories
```

Use PHP 8.4.1+ for the dependencies installed in this checkout; the default system PHP is still 8.3. The Wamp PHP 8.4.15 command is shown under verification below. No new migration or dependency is required.

| File relative to server | Responsibility |
| --- | --- |
| app/Http/Controllers/Admin/CategoryController.php | Paginated index, creation, retrieval, update, and safe deletion. |
| app/Http/Requests/Admin/IndexCategoryRequest.php | Validates page and per_page; confirms admin role. |
| app/Http/Requests/Admin/StoreCategoryRequest.php | Validates name and unique slug; confirms admin role. |
| app/Http/Requests/Admin/UpdateCategoryRequest.php | Reuses authorization, supports PUT/PATCH, excludes the bound category from uniqueness checks. |
| app/Http/Resources/Admin/CategoryResource.php | Explicit id, name, slug, created_at, updated_at responses. |
| routes/api/admin.php | Registers Route::apiResource within the existing admin group. |
| tests/Feature/Admin/CategoryTest.php | Exercises CRUD, validation, pagination, authorization, CSRF, missing records, and deletion conflicts. |

The existing Category model and categories migration already supply the fillable fields, timestamps, unique slug, and restrictive course foreign key. They were not changed.

## Rules and response behavior

- Both name and slug are required on creation and PUT replacement. PATCH validates only supplied fields; supplied null/empty fields are invalid. An empty PATCH is a harmless no-op.
- Name is a string of at most 255 characters; names may repeat and may contain Arabic or other Unicode text.
- Slug is explicitly supplied, unique, at most 255 characters, and consists of lowercase ASCII letters/numbers separated by single hyphens. It is not generated or silently changed. Examples: web-development, design, course-101. Spaces, uppercase letters, underscores, leading/trailing hyphens, and repeated hyphens are rejected.
- Update uniqueness ignores only the server-resolved route model, never a client-supplied ID. Unknown body fields are discarded by validated(); clients cannot choose or overwrite IDs/timestamps.
- Index defaults to 15 rows per page, permits 1-100, and orders by ID ascending. Page must be a positive integer. Paginated resource responses include Laravel's data, links, and meta structure. Empty results return 200 with data=[].
- Creation returns 201 and a Location header pointing to the show endpoint. Show/update return 200; deletion returns 204 with no body. Unknown category IDs return 404.
- Categories do not use SoftDeletes. Deletion is permanent for unused categories. If any live or soft-deleted course belongs to the category, deletion returns 409. Reassign those courses first. A transaction locks the parent category before checking/deleting; MySQL's foreign key restriction remains the final safeguard. SQLite tests do not prove MySQL concurrency behavior.
- The route middleware protects all actions, including show and destroy, which have no request body to validate. Form Requests additionally authorize actions with validated input. No extra policy layer is needed for this admin-only CRUD.

## Routes

All URLs use base `http://localhost:8000` and the existing Sanctum cookie session.

| Method | URL | Controller action | Success |
| --- | --- | --- | --- |
| GET | /api/admin/categories | index | 200 |
| POST | /api/admin/categories | store | 201 |
| GET | /api/admin/categories/{category} | show | 200 |
| PUT | /api/admin/categories/{category} | update (both fields) | 200 |
| PATCH | /api/admin/categories/{category} | update (partial) | 200 |
| DELETE | /api/admin/categories/{category} | destroy | 204 |

## API testing setup

Start MySQL and the Laravel API using the [authentication guide](step-4-authentication.md). Use the admin created by `php artisan app:create-admin admin@example.com --name="Project Admin"`.

First GET `/sanctum/csrf-cookie`, then POST `/login` with the admin credentials. Preserve the session cookie. All requests send:

```http
Accept: application/json
Origin: http://localhost:5173
```

POST, PUT, PATCH, and DELETE additionally send the URL-decoded XSRF-TOKEN cookie as `X-XSRF-TOKEN`, along with the session cookie. JSON bodies use `Content-Type: application/json`. The existing Postman authentication collection contains cookie initialization/login examples. A dedicated [category Postman collection](../../server/tests/Postman/TRENEDU-categories.postman_collection.json) is also provided; it captures category_id after creation. Its collection has not been executed in Postman CLI; automated checks use Laravel tests.

### Create

**POST** `http://localhost:8000/api/admin/categories`

```json
{"name":"Web Development","slug":"web-development"}
```

Expected **201** and `Location: http://localhost:8000/api/admin/categories/1` (actual ID may differ):

```json
{"data":{"id":1,"name":"Web Development","slug":"web-development","created_at":"2026-12-17T12:00:00.000000Z","updated_at":"2026-12-17T12:00:00.000000Z"}}
```

### List

**GET** `http://localhost:8000/api/admin/categories?per_page=15&page=1` (no body).

Expected **200**. The data array contains the same category resource fields as create/show; links and meta contain pagination information. For one record, key response fields are:

```json
{"data":[{"id":1,"name":"Web Development","slug":"web-development","created_at":"2026-12-17T12:00:00.000000Z","updated_at":"2026-12-17T12:00:00.000000Z"}],"meta":{"current_page":1,"per_page":15,"total":1,"last_page":1}}
```

The example above omits Laravel's links object and additional meta pagination fields for readability. The actual response includes them.

### Show

**GET** `http://localhost:8000/api/admin/categories/1` (no body).

Expected **200**:

```json
{"data":{"id":1,"name":"Web Development","slug":"web-development","created_at":"2026-12-17T12:00:00.000000Z","updated_at":"2026-12-17T12:00:00.000000Z"}}
```

### Replace

**PUT** `http://localhost:8000/api/admin/categories/1`

```json
{"name":"Backend Development","slug":"backend-development"}
```

Expected **200**:

```json
{"data":{"id":1,"name":"Backend Development","slug":"backend-development","created_at":"2026-12-17T12:00:00.000000Z","updated_at":"2026-12-17T12:05:00.000000Z"}}
```

### Partial update

**PATCH** `http://localhost:8000/api/admin/categories/1`

```json
{"name":"Backend Engineering"}
```

Expected **200**; the existing slug remains unchanged:

```json
{"data":{"id":1,"name":"Backend Engineering","slug":"backend-development","created_at":"2026-12-17T12:00:00.000000Z","updated_at":"2026-12-17T12:10:00.000000Z"}}
```

### Delete

**DELETE** `http://localhost:8000/api/admin/categories/1` (no body; include CSRF header).

Expected **204**, empty body, if no courses reference it. A subsequent show request returns 404.

If a live or archived course still references the category, expected **409**:

```json
{"message":"Cannot delete a category that has courses. Reassign its courses first."}
```

### Error examples

Creating a duplicate slug returns **422**:

```json
{"message":"The slug has already been taken.","errors":{"slug":["The slug has already been taken."]}}
```

Guests get **401**. Students, instructors, and suspended admins get **403**. Missing/stale CSRF cookies on writes return **419**. Missing or invalid fields, duplicate slugs, and invalid pagination return **422**. Exact error text may depend on locale; APP_DEBUG=true can add debug details locally.

## Verification

The focused category suite checks the complete CRUD sequence, server IDs, Location header, partial updates, unchanged unique slug, stable pagination, input length/format/uniqueness, missing records, all actions as guest/non-admin/suspended admin, course-preserving deletion (including soft-deleted courses), and CSRF enforcement outside Laravel's test bypass.

From `server`:

```powershell
& 'C:\wamp64\bin\php\php8.4.15\php.exe' -n -d extension_dir=C:\wamp64\bin\php\php8.4.15\ext -d extension=pdo_sqlite -d extension=mbstring -d extension=openssl -d extension=fileinfo vendor/phpunit/phpunit/phpunit tests/Feature/Admin/CategoryTest.php
```

Tests use isolated SQLite in memory and do not change the application database. Live MySQL execution/concurrency and Postman/browser operation remain unverified. No migrations or frontend work were required by this feature.

## Full code

The following snapshots are the complete implementation files and route wiring, with paths relative to the repository root.

### server/app/Http/Controllers/Admin/CategoryController.php

```php
<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\IndexCategoryRequest;
use App\Http\Requests\Admin\StoreCategoryRequest;
use App\Http\Requests\Admin\UpdateCategoryRequest;
use App\Http\Resources\Admin\CategoryResource;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

class CategoryController extends Controller
{
    public function index(IndexCategoryRequest $request): AnonymousResourceCollection
    {
        $categories = Category::query()->orderBy('id')
            ->paginate($request->integer('per_page', 15))->withQueryString();

        return CategoryResource::collection($categories);
    }

    public function store(StoreCategoryRequest $request): JsonResponse
    {
        $category = Category::create($request->validated());

        return (new CategoryResource($category))->response()->setStatusCode(201)
            ->header('Location', route('admin.categories.show', $category));
    }

    public function show(Category $category): CategoryResource
    {
        return new CategoryResource($category);
    }

    public function update(UpdateCategoryRequest $request, Category $category): CategoryResource
    {
        $category->update($request->validated());

        return new CategoryResource($category->refresh());
    }

    public function destroy(Category $category): Response
    {
        DB::transaction(function () use ($category): void {
            $category = Category::query()->lockForUpdate()->findOrFail($category->id);

            abort_if(
                $category->courses()->withTrashed()->exists(),
                409,
                'Cannot delete a category that has courses. Reassign its courses first.'
            );

            $category->delete();
        });

        return response()->noContent();
    }
}
```

### server/app/Http/Requests/Admin/IndexCategoryRequest.php

```php
<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class IndexCategoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->role === 'admin';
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

### server/app/Http/Requests/Admin/StoreCategoryRequest.php

```php
<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreCategoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->role === 'admin';
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'slug' => ['required', 'string', 'max:255', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/', Rule::unique('categories', 'slug')],
        ];
    }
}
```

### server/app/Http/Requests/Admin/UpdateCategoryRequest.php

```php
<?php

namespace App\Http\Requests\Admin;

use Illuminate\Validation\Rule;

class UpdateCategoryRequest extends StoreCategoryRequest
{
    public function rules(): array
    {
        $presence = $this->isMethod('PATCH') ? ['sometimes', 'required'] : ['required'];

        return [
            'name' => [...$presence, 'string', 'max:255'],
            'slug' => [...$presence, 'string', 'max:255', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                Rule::unique('categories', 'slug')->ignore($this->route('category'))],
        ];
    }
}
```

### server/app/Http/Resources/Admin/CategoryResource.php

```php
<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CategoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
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
});
```

### server/routes/api/admin.php

```php
<?php

use App\Http\Controllers\Admin\InstructorController;
use App\Http\Controllers\Admin\CategoryController;
use Illuminate\Support\Facades\Route;

Route::prefix('admin')->name('admin.')->middleware('admin')->group(function () {
    Route::apiResource('categories', CategoryController::class);
    Route::apiResource('instructors', InstructorController::class)->only('store');
});
```

### server/tests/Feature/Admin/CategoryTest.php

```php
<?php

namespace Tests\Feature\Admin;

use App\Models\Category;
use App\Models\Course;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CategoryTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_create_show_update_and_delete_a_category(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web');
        $response = $this->postJson('/api/admin/categories', [
            'name' => 'Web Development', 'slug' => 'web-development', 'id' => 999,
        ])->assertCreated()->assertJsonPath('data.name', 'Web Development');
        $id = $response->json('data.id');
        $response->assertHeader('Location', route('admin.categories.show', $id));
        $this->assertNotSame(999, $id);
        $this->getJson('/api/admin/categories/'.$id)->assertOk()->assertJsonStructure([
            'data' => ['id', 'name', 'slug', 'created_at', 'updated_at'],
        ]);
        $this->putJson('/api/admin/categories/'.$id, [
            'name' => 'Backend', 'slug' => 'backend',
        ])->assertOk()->assertJsonPath('data.slug', 'backend');
        $this->patchJson('/api/admin/categories/'.$id, ['name' => 'Backend Development'])
            ->assertOk()->assertJsonPath('data.slug', 'backend')->assertJsonPath('data.name', 'Backend Development');
        $this->patchJson('/api/admin/categories/'.$id, ['slug' => 'backend'])->assertOk();
        $this->deleteJson('/api/admin/categories/'.$id)->assertNoContent();
        $this->assertDatabaseMissing('categories', ['id' => $id]);
        $this->getJson('/api/admin/categories/'.$id)->assertNotFound();
    }

    public function test_index_is_paginated_with_validated_page_sizes_and_stable_order(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web');
        foreach (range(1, 16) as $number) {
            Category::create(['name' => 'Category '.$number, 'slug' => 'category-'.$number]);
        }
        $this->getJson('/api/admin/categories')->assertOk()->assertJsonCount(15, 'data')
            ->assertJsonPath('meta.total', 16)->assertJsonPath('meta.per_page', 15)->assertJsonPath('data.0.slug', 'category-1');
        $this->getJson('/api/admin/categories?per_page=2&page=2')->assertOk()->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.slug', 'category-3')->assertJsonPath('meta.current_page', 2)
            ->assertJsonStructure(['data', 'links', 'meta']);
        $this->getJson('/api/admin/categories?per_page=101&page=0')->assertUnprocessable()
            ->assertJsonValidationErrors(['per_page', 'page']);
    }

    public function test_invalid_and_duplicate_slugs_are_rejected_and_put_requires_both_fields(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web');
        $first = Category::create(['name' => 'Development', 'slug' => 'development']);
        $second = Category::create(['name' => 'Design', 'slug' => 'design']);
        $this->postJson('/api/admin/categories', [])->assertUnprocessable()->assertJsonValidationErrors(['name', 'slug']);
        foreach (['Development', 'web development', '-development', 'development-', 'web--development', 'development'] as $slug) {
            $this->postJson('/api/admin/categories', ['name' => 'Example', 'slug' => $slug])
                ->assertUnprocessable()->assertJsonValidationErrors('slug');
        }
        $this->postJson('/api/admin/categories', ['name' => str_repeat('a', 256), 'slug' => str_repeat('a', 256)])
            ->assertUnprocessable()->assertJsonValidationErrors(['name', 'slug']);
        $this->putJson('/api/admin/categories/'.$first->id, ['name' => 'Renamed'])
            ->assertUnprocessable()->assertJsonValidationErrors('slug');
        $this->patchJson('/api/admin/categories/'.$first->id, ['slug' => $second->slug])
            ->assertUnprocessable()->assertJsonValidationErrors('slug');
        $this->patchJson('/api/admin/categories/'.$first->id, ['name' => null, 'slug' => null])
            ->assertUnprocessable()->assertJsonValidationErrors(['name', 'slug']);
        $this->assertDatabaseHas('categories', ['id' => $first->id, 'name' => 'Development', 'slug' => 'development']);
    }

    public function test_deleting_a_category_with_active_or_archived_courses_returns_conflict(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web');
        $instructor = User::factory()->create(['role' => 'instructor']);
        $category = Category::create(['name' => 'Development', 'slug' => 'development']);
        $course = Course::create([
            'instructor_id' => $instructor->id, 'category_id' => $category->id,
            'title' => 'Laravel', 'slug' => 'laravel', 'description' => 'Introduction',
        ]);
        $this->deleteJson('/api/admin/categories/'.$category->id)->assertConflict();
        $course->delete();
        $this->deleteJson('/api/admin/categories/'.$category->id)->assertConflict()->assertJsonPath(
            'message',
            'Cannot delete a category that has courses. Reassign its courses first.'
        );
        $this->assertDatabaseHas('categories', ['id' => $category->id]);
        $this->assertSoftDeleted($course);
    }

    public function test_all_category_actions_require_an_active_admin(): void
    {
        $category = Category::create(['name' => 'Development', 'slug' => 'development']);
        $actions = [
            ['GET', '/api/admin/categories'], ['POST', '/api/admin/categories'],
            ['GET', '/api/admin/categories/'.$category->id], ['PUT', '/api/admin/categories/'.$category->id],
            ['PATCH', '/api/admin/categories/'.$category->id], ['DELETE', '/api/admin/categories/'.$category->id],
        ];
        foreach ($actions as [$method, $url]) {
            $this->json($method, $url)->assertUnauthorized();
        }
        foreach ([['student', 'active'], ['instructor', 'active'], ['admin', 'suspended']] as [$role, $status]) {
            $this->app['auth']->forgetGuards();
            $this->actingAs(User::factory()->create(['role' => $role, 'status' => $status]), 'web');
            foreach ($actions as [$method, $url]) {
                $this->json($method, $url, ['name' => 'Attempt', 'slug' => 'attempt'])->assertForbidden();
            }
        }
        $this->assertDatabaseHas('categories', ['id' => $category->id, 'name' => 'Development']);
        $this->assertDatabaseCount('categories', 1);
    }

    public function test_missing_categories_return_not_found_for_an_admin(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web');
        foreach (['GET', 'PUT', 'PATCH', 'DELETE'] as $method) {
            $this->json($method, '/api/admin/categories/99999', ['name' => 'Example', 'slug' => 'example'])->assertNotFound();
        }
    }

    public function test_stateful_category_writes_require_csrf(): void
    {
        $this->app['env'] = 'local';
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web')->withHeader('Origin', 'http://localhost:5173');
        $body = ['name' => 'Development', 'slug' => 'development'];
        $this->withSession(['_token' => 'known-csrf'])->postJson('/api/admin/categories', $body)->assertStatus(419);
        $this->withSession(['_token' => 'known-csrf'])->withHeader('X-CSRF-TOKEN', 'known-csrf')
            ->postJson('/api/admin/categories', $body)->assertCreated();
    }
}
```
