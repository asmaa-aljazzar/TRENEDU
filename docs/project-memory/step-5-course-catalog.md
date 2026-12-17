# Public course catalog API

Guests can browse published courses and open a course by slug. Both endpoints query published courses and exclude soft-deleted courses. They expose public course metadata, a category, and the instructor's display name. A course with a deleted instructor shows `instructor: null` and is omitted from that instructor's filter results. The course's publication status controls its catalog visibility.

## Artisan commands

Run from `server` with the PHP executable used by this checkout. The scaffolds already exist. The catalog uses existing course, category and instructor data.

```powershell
rtk proxy php artisan make:controller Catalog/CatalogCourseController
rtk proxy php artisan make:request Catalog/IndexCatalogCourseRequest
rtk proxy php artisan make:resource Catalog/CatalogCourseResource
rtk proxy php artisan make:test Catalog/CourseCatalogTest
rtk proxy php artisan route:list --name=catalog
rtk proxy php artisan test --filter=CourseCatalogTest
```

## Files

| File under `server` | Purpose |
| --- | --- |
| `app/Http/Requests/Catalog/IndexCatalogCourseRequest.php` | Validates search, filters, sorting, and pagination. |
| `app/Http/Resources/Catalog/CatalogCourseResource.php` | Formats course cards and details with an explicit list of public fields. |
| `app/Http/Controllers/Catalog/CatalogCourseController.php` | Uses the same published-course query for browsing and detail views. |
| `routes/api/catalog.php` | Declares the public list and detail endpoints. |
| `routes/api.php` | Loads the catalog routes outside the authentication group. |
| `tests/Feature/Catalog/CourseCatalogTest.php` | Covers guest access, publication, private fields, filtering, sorting, and pagination. |

## Routes

| Method | URL | Success |
| --- | --- | --- |
| GET | `/api/courses` | Paginated course cards, `200` |
| GET | `/api/courses/{slug}` | Full public course description and optional intro video ID, `200` |

A missing, unpublished, or soft-deleted slug returns `404`. Course cards contain an excerpt. Details also include the full description and intro YouTube ID, when one is set. Management notes, instructor emails, lesson content, and enrollment records are omitted.

## List query parameters

| Parameter | Accepted values |
| --- | --- |
| `search` | 1 to 100 characters. Case-insensitive substring search across title and description. The characters `%` and `_` match literally. |
| `category_id` | Positive integer. |
| `instructor_id` | Positive integer for a nondeleted instructor. |
| `language` | A course language code, such as `en`, `ar`, or `en-US`. |
| `level` | `beginner`, `intermediate`, `advanced`, or `all_levels`. |
| `pricing` | `free` for zero price or `paid` for positive price. |
| `min_price`, `max_price` | Inclusive numeric bounds with up to two decimal places. When both are present, the maximum must be at least the minimum. |
| `sort` | `newest` (default), `price_asc`, or `price_desc`. |
| `page`, `per_page` | Positive page number and 1 to 100 items per page. The default page size is 15. |

Filters combine. A valid category or instructor ID with no matching published courses returns an empty collection. The default order places the latest publication dates first, with undated courses last. Ties use the course ID in descending order. The catalog returns prices as decimal strings and uses the app's existing USD course pricing.

## API testing examples

Use `http://localhost:8000` and send `Accept: application/json`. For a cross-origin browser test, send the configured React origin, which defaults to `Origin: http://localhost:5173`. These requests have no body and require no login or CSRF token.

### Browse

`GET /api/courses?search=laravel&category_id=2&language=en&level=beginner&pricing=paid&min_price=10.00&max_price=50.00&sort=price_asc&per_page=10&page=1`

Expect `200` with course cards under `data[]`, page links under `links`, and page counts under `meta`. An example card appears below.

```json
{
  "id": 12,
  "slug": "laravel-api-basics",
  "title": "Laravel API Basics",
  "excerpt": "Learn to build a REST API with Laravel.",
  "language": "en",
  "level": "beginner",
  "price": "24.99",
  "currency": "USD",
  "is_free": false,
  "published_at": "2026-12-17T12:00:00.000000Z",
  "category": {"id": 2, "name": "Development", "slug": "development"},
  "instructor": {"id": 8, "name": "Rana Example"}
}
```

### View a course

`GET /api/courses/laravel-api-basics` returns `200` with one object under `data`. It includes the card fields and adds `description` and `intro_youtube_id`.

```json
{
  "data": {
    "id": 12,
    "slug": "laravel-api-basics",
    "title": "Laravel API Basics",
    "excerpt": "Learn to build a REST API with Laravel.",
    "description": "Learn to build a REST API with Laravel.",
    "language": "en",
    "level": "beginner",
    "price": "24.99",
    "currency": "USD",
    "is_free": false,
    "intro_youtube_id": null,
    "published_at": "2026-12-17T12:00:00.000000Z",
    "category": {"id": 2, "name": "Development", "slug": "development"},
    "instructor": {"id": 8, "name": "Rana Example"}
  }
}
```

### Check error cases

- Request a known draft slug or a missing slug. Expect `404`.
- Send `GET /api/courses?min_price=50&max_price=10&per_page=101`. Expect `422` with validation errors under `errors.max_price` and `errors.per_page`.
- Send `GET /api/courses?category_id=999999` when no published courses match. Expect `200` with `data: []`.

## Full code

These snapshots contain the catalog implementation, routes, and tests.

### `server/app/Http/Requests/Catalog/IndexCatalogCourseRequest.php`

```php
<?php

namespace App\Http\Requests\Catalog;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IndexCatalogCourseRequest extends FormRequest
{
    public function rules(): array
    {
        $priceRules = ['sometimes', 'required', 'numeric', 'decimal:0,2', 'min:0', 'max:9999999999.99'];
        $maxPriceRules = $this->filled('min_price') ? [...$priceRules, 'gte:min_price'] : $priceRules;

        return [
            'search' => ['sometimes', 'required', 'string', 'max:100'],
            'category_id' => ['sometimes', 'required', 'integer', 'min:1'],
            'instructor_id' => ['sometimes', 'required', 'integer', 'min:1'],
            'language' => ['sometimes', 'required', 'string', 'max:10', 'regex:/^[a-z]{2,3}(?:-[A-Z]{2})?$/'],
            'level' => ['sometimes', 'required', Rule::in(['beginner', 'intermediate', 'advanced', 'all_levels'])],
            'pricing' => ['sometimes', 'required', Rule::in(['free', 'paid'])],
            'min_price' => $priceRules,
            'max_price' => $maxPriceRules,
            'sort' => ['sometimes', 'required', Rule::in(['newest', 'price_asc', 'price_desc'])],
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
        ];
    }
}
```

### `server/app/Http/Resources/Catalog/CatalogCourseResource.php`

```php
<?php

namespace App\Http\Resources\Catalog;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Str;

class CatalogCourseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $detail = $request->routeIs('catalog.courses.show');

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'title' => $this->title,
            'excerpt' => Str::limit($this->description, 240),
            'description' => $this->when($detail, $this->description),
            'language' => $this->language,
            'level' => $this->level,
            'price' => $this->price,
            'currency' => $this->currency,
            'is_free' => $this->price === '0.00',
            'intro_youtube_id' => $this->when($detail, $this->intro_youtube_id),
            'published_at' => $this->published_at?->toISOString(),
            'category' => $this->whenLoaded('category', fn () => [
                'id' => $this->category->id,
                'name' => $this->category->name,
                'slug' => $this->category->slug,
            ]),
            'instructor' => $this->whenLoaded('instructor', fn () => [
                'id' => $this->instructor->id,
                'name' => $this->instructor->name,
            ]),
        ];
    }
}
```

### `server/app/Http/Controllers/Catalog/CatalogCourseController.php`

```php
<?php

namespace App\Http\Controllers\Catalog;

use App\Http\Controllers\Controller;
use App\Http\Requests\Catalog\IndexCatalogCourseRequest;
use App\Http\Resources\Catalog\CatalogCourseResource;
use App\Models\Course;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Str;

class CatalogCourseController extends Controller
{
    public function index(IndexCatalogCourseRequest $request): AnonymousResourceCollection
    {
        $courses = $this->publishedCourses();
        $filters = $request->validated();

        foreach ($request->safe()->only(['category_id', 'language', 'level']) as $field => $value) {
            $courses->where($field, $value);
        }

        if (isset($filters['instructor_id'])) {
            $courses->whereHas('instructor', fn (Builder $instructor) => $instructor->withoutTrashed()
                ->whereKey($filters['instructor_id']));
        }

        if (isset($filters['search'])) {
            $pattern = '%'.strtr(Str::lower($filters['search']), ['!' => '!!', '%' => '!%', '_' => '!_']).'%';
            $courses->where(fn (Builder $query) => $query->whereRaw("LOWER(title) LIKE ? ESCAPE '!'", [$pattern])
                ->orWhereRaw("LOWER(description) LIKE ? ESCAPE '!'", [$pattern]));
        }

        if (isset($filters['pricing'])) {
            $courses->where('price', $filters['pricing'] === 'free' ? '=' : '>', 0);
        }
        if (isset($filters['min_price'])) {
            $courses->where('price', '>=', $filters['min_price']);
        }
        if (isset($filters['max_price'])) {
            $courses->where('price', '<=', $filters['max_price']);
        }

        match ($filters['sort'] ?? 'newest') {
            'price_asc' => $courses->orderBy('price'),
            'price_desc' => $courses->orderByDesc('price'),
            default => $courses->orderByDesc('published_at'),
        };
        $courses->orderByDesc('id');

        return CatalogCourseResource::collection(
            $courses->paginate($request->integer('per_page', 15))->withQueryString()
        );
    }

    public function show(string $slug): CatalogCourseResource
    {
        return new CatalogCourseResource($this->publishedCourses()->where('slug', $slug)->firstOrFail());
    }

    private function publishedCourses(): Builder
    {
        return Course::query()->where('status', 'published')->with([
            'category:id,name,slug',
            'instructor' => fn ($instructor) => $instructor->select('id', 'name')->withoutTrashed(),
        ]);
    }
}
```

### `server/routes/api/catalog.php`

```php
<?php

use App\Http\Controllers\Catalog\CatalogCourseController;
use Illuminate\Support\Facades\Route;

Route::name('catalog.')->group(function () {
    Route::get('courses', [CatalogCourseController::class, 'index'])->name('courses.index');
    Route::get('courses/{slug}', [CatalogCourseController::class, 'show'])
        ->where('slug', '[a-z0-9]+(?:-[a-z0-9]+)*')->name('courses.show');
});
```

### `server/routes/api.php`

```php
<?php

use App\Http\Controllers\Auth\CurrentUserController;
use App\Http\Controllers\Billing\StripeWebhookController;
use Illuminate\Support\Facades\Route;
use Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful;

Route::post('stripe/webhook', StripeWebhookController::class)
    ->withoutMiddleware(EnsureFrontendRequestsAreStateful::class)->name('stripe.webhook');

require __DIR__.'/api/catalog.php';

Route::middleware(['auth:sanctum', 'active', 'verified'])->group(function () {
    Route::get('/user', CurrentUserController::class)->name('user.show');
    require __DIR__.'/api/admin.php';
    require __DIR__.'/api/instructor.php';
    require __DIR__.'/api/student.php';
});
```

### `server/tests/Feature/Catalog/CourseCatalogTest.php`

```php
<?php

namespace Tests\Feature\Catalog;

use App\Models\Category;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CourseCatalogTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_can_browse_and_view_only_published_courses_and_public_fields(): void
    {
        [$category, $instructor] = $this->fixtures();
        $course = $this->course($category, $instructor, 'public-course', [
            'description' => str_repeat('Public course description. ', 20),
            'intro_youtube_id' => 'dQw4w9WgXcQ',
            'ai_review_note' => 'Confidential editorial note',
        ]);
        Lesson::create(['course_id' => $course->id, 'title' => 'Private lesson', 'position' => 1]);
        foreach (['draft', 'pending_review', 'rejected', 'archived'] as $status) {
            $this->course($category, $instructor, $status, ['status' => $status]);
        }
        $this->course($category, $instructor, 'deleted-course')->delete();

        $this->getJson('/api/courses?status=draft')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'public-course')
            ->assertJsonMissingPath('data.0.description')->assertJsonMissingPath('data.0.intro_youtube_id');

        $this->getJson('/api/courses/public-course')->assertOk()
            ->assertJsonPath('data.description', $course->description)
            ->assertJsonPath('data.intro_youtube_id', 'dQw4w9WgXcQ')
            ->assertJsonPath('data.category.slug', $category->slug)
            ->assertJsonPath('data.instructor.name', $instructor->name)
            ->assertJsonMissingPath('data.instructor.email')
            ->assertJsonMissingPath('data.ai_review_note')
            ->assertJsonMissingPath('data.lessons');

        foreach (['draft', 'pending_review', 'rejected', 'archived', 'deleted-course', 'missing'] as $slug) {
            $this->getJson('/api/courses/'.$slug)->assertNotFound();
        }

        $instructor->delete();
        $this->getJson('/api/courses/public-course')->assertOk()->assertJsonPath('data.instructor', null);
        $this->getJson('/api/courses?instructor_id='.$instructor->id)->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_filters_combine_and_price_sort_is_stable_across_pages(): void
    {
        [$category, $instructor] = $this->fixtures();
        $anotherCategory = Category::create(['name' => 'Design', 'slug' => 'design']);
        $anotherInstructor = User::factory()->create(['role' => 'instructor']);
        $filters = ['language' => 'ar', 'level' => 'advanced'];
        $older = $this->course($category, $instructor, 'older', $filters + ['price' => '15.00']);
        $newer = $this->course($category, $instructor, 'newer', $filters + ['price' => '15.00']);
        $this->course($category, $instructor, 'too-expensive', $filters + ['price' => '30.00']);
        $this->course($category, $instructor, 'free-course', $filters + ['price' => '0.00']);
        $this->course($anotherCategory, $instructor, 'other-category', $filters + ['price' => '15.00']);
        $this->course($category, $anotherInstructor, 'other-instructor', $filters + ['price' => '15.00']);
        $this->course($category, $instructor, 'default-language-and-level', ['price' => '15.00']);

        $query = http_build_query([
            'category_id' => $category->id, 'instructor_id' => $instructor->id,
            'language' => 'ar', 'level' => 'advanced', 'pricing' => 'paid', 'min_price' => '10.00',
            'max_price' => '20.00', 'sort' => 'price_asc', 'per_page' => 1,
        ]);
        $page = $this->getJson('/api/courses?'.$query)->assertOk()->assertJsonPath('meta.total', 2)
            ->assertJsonPath('data.0.id', $newer->id)->assertJsonPath('data.0.price', '15.00');
        $this->assertStringContainsString('pricing=paid', $page->json('links.next'));
        $this->getJson('/api/courses?'.$query.'&page=2')->assertOk()->assertJsonPath('data.0.id', $older->id);
        $this->getJson('/api/courses?pricing=free')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.is_free', true);
        $this->getJson('/api/courses?sort=price_desc')->assertOk()->assertJsonPath('data.0.slug', 'too-expensive');
    }

    public function test_search_is_case_insensitive_literal_and_cannot_include_unpublished_courses(): void
    {
        [$category, $instructor] = $this->fixtures();
        $this->course($category, $instructor, 'title-match', ['title' => 'Learn SQL_101', 'published_at' => now()->subDay()]);
        $this->course($category, $instructor, 'description-match', ['description' => 'Includes sql_101 examples.']);
        $this->course($category, $instructor, 'not-a-literal-match', ['title' => 'Learn SQLX101']);
        $this->course($category, $instructor, 'unpublished-match', ['description' => 'SQL_101', 'status' => 'draft']);

        $this->getJson('/api/courses?search=sql_101')->assertOk()->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.slug', 'description-match')->assertJsonPath('data.1.slug', 'title-match');
        $this->getJson('/api/courses?search=%25')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson('/api/courses?category_id=99999')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_catalog_rejects_invalid_filters_and_pagination(): void
    {
        $this->getJson('/api/courses?level=expert&pricing=unknown&language=english&sort=bad&min_price=20&max_price=10&page=0&per_page=101')
            ->assertUnprocessable()->assertJsonValidationErrors([
                'level', 'pricing', 'language', 'sort', 'max_price', 'page', 'per_page',
            ]);
        $this->getJson('/api/courses?max_price=-1&category_id=0&instructor_id[]=1&search=')
            ->assertUnprocessable()->assertJsonValidationErrors(['max_price', 'category_id', 'instructor_id', 'search']);
    }

    private function fixtures(): array
    {
        return [
            Category::create(['name' => 'Development', 'slug' => 'development']),
            User::factory()->create(['role' => 'instructor']),
        ];
    }

    private function course(Category $category, User $instructor, string $slug, array $attributes = []): Course
    {
        return $instructor->courses()->create($attributes + [
            'title' => $slug,
            'slug' => $slug,
            'description' => 'Course description.',
            'category_id' => $category->id,
            'status' => 'published',
            'published_at' => now(),
        ]);
    }
}
```
