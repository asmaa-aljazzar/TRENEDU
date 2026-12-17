# Enrolled learner course content API

The learner API serves lesson outlines, lesson details, resource links, and task instructions for published courses. Task details include quiz prompts and choices using the same IDs accepted by the submissions API. The responses use dedicated learner resources to keep answer keys and grading data private.

## Artisan commands

Run from `server` with the PHP version configured for this checkout. These scaffold files already exist. This feature uses the existing course, enrollment, lesson, resource, and task tables.

```powershell
rtk proxy php artisan make:request CourseContent/ViewCourseContentRequest
rtk proxy php artisan make:request CourseContent/IndexCourseContentRequest
rtk proxy php artisan make:controller CourseContent/LearnerLessonController
rtk proxy php artisan make:controller CourseContent/LearnerResourceController
rtk proxy php artisan make:controller CourseContent/LearnerTaskController
rtk proxy php artisan make:resource CourseContent/LearnerLessonResource
rtk proxy php artisan make:resource CourseContent/LearnerLinkResource
rtk proxy php artisan make:resource CourseContent/LearnerTaskResource
rtk proxy php artisan make:test CourseContent/CourseContentTest
rtk proxy php artisan route:list --name=student.courses.lessons
rtk proxy php artisan test --filter=CourseContentTest
```

## Files

| File under `server` | Purpose |
| --- | --- |
| `app/Policies/EnrollmentPolicy.php` | Checks the course status, learner eligibility, and enrollment. |
| `app/Policies/LessonProgressPolicy.php`, `app/Policies/SubmissionPolicy.php` | Use the same enrollment check for progress and attempts. |
| `app/Http/Requests/CourseContent/ViewCourseContentRequest.php` | Authorizes content reads for the course in the URL. |
| `app/Http/Requests/CourseContent/IndexCourseContentRequest.php` | Applies the same authorization and validates pagination. |
| `app/Http/Controllers/CourseContent/LearnerLessonController.php` | Serves the outline and lesson detail. |
| `app/Http/Controllers/CourseContent/LearnerResourceController.php` | Serves resource links by lesson. |
| `app/Http/Controllers/CourseContent/LearnerTaskController.php` | Serves task summaries and details. |
| `app/Http/Resources/CourseContent/LearnerLessonResource.php`, `LearnerLinkResource.php`, `LearnerTaskResource.php` | Format learner responses and only return approved fields. |
| `routes/api/student.php` | Registers six read routes with scoped binding and private, no-store responses. |
| `tests/Feature/CourseContent/CourseContentTest.php` | Exercises access, revocation, nested IDs, cache headers, and quiz privacy. |

## Access and response rules

- An active, verified student can read a published course when their enrollment is active or completed and has no revocation timestamp. An active instructor enrolled in another instructor's course uses the same learner URLs. Course owners and admins use their existing management endpoints.
- Course IDs come from the public catalog. Lesson, resource, and task IDs come from the content lists. Scoped binding checks that every child belongs to its parent. Deleted courses, lessons, and tasks are excluded.
- Lists accept `page` and `per_page`, with 15 rows by default and a maximum of 100. Lessons sort by position and ID. Resource links and tasks sort by ID.
- Lesson details include the lesson text and YouTube ID. Task details include instructions, due date, pass score, and a list of sanitized questions for quizzes. Assignments return an empty questions list. A task remains readable after its due date. Submission deadlines are enforced by the submissions API.
- Enrollment gates delivery of lesson video IDs and resource URLs from Laravel. The external hosts control access to the videos and files themselves. Successful content responses send `Cache-Control: no-store, private`.

## Routes

All routes return `200` on success.

| Method | URL | Response |
| --- | --- | --- |
| GET | `/api/student/courses/{course}/lessons` | Paginated lesson outline |
| GET | `/api/student/courses/{course}/lessons/{lesson}` | Lesson detail |
| GET | `/api/student/courses/{course}/lessons/{lesson}/resources` | Paginated resource links |
| GET | `/api/student/courses/{course}/lessons/{lesson}/resources/{resource}` | Resource link detail |
| GET | `/api/student/courses/{course}/lessons/{lesson}/tasks` | Paginated task summaries |
| GET | `/api/student/courses/{course}/lessons/{lesson}/tasks/{task}` | Task instructions and learner-visible quiz questions |

## API testing examples

Use `http://localhost:8000`. Initialize a Sanctum session with `GET /sanctum/csrf-cookie` and `POST /login`, and keep the session cookies. Send `Accept: application/json` and `Origin: http://localhost:5173` on these reads. The examples have no body. Use a test learner enrolled in published course `1`. IDs and dates below are examples. [Authentication guide](step-4-authentication.md) and [course enrollments guide](step-5-enrollments.md)

### Read lessons

`GET /api/student/courses/1/lessons?per_page=10&page=1` returns rows like `{"id":2,"course_id":1,"title":"Routing","position":1}` under `data[]`, with pagination `links` and `meta`.

`GET /api/student/courses/1/lessons/2` returns the lesson text and video ID with the same identifiers.

```json
{"data":{"id":2,"course_id":1,"title":"Routing","position":1,"youtube_id":"dQw4w9WgXcQ","content":"Define and test your first route."}}
```

### Read resources

`GET /api/student/courses/1/lessons/2/resources` returns a paginated array of resource links under `data[]`. `GET /api/student/courses/1/lessons/2/resources/3` returns a single link.

```json
{"data":{"id":3,"lesson_id":2,"title":"Worksheet","file_url":"https://example.com/sheet.pdf"}}
```

### Read tasks

`GET /api/student/courses/1/lessons/2/tasks` returns paginated task summaries with `id`, `lesson_id`, `title`, `type`, `due_at`, and `pass_score`. `GET /api/student/courses/1/lessons/2/tasks/4` adds instructions and questions.

```json
{
  "data": {
    "id": 4,
    "lesson_id": 2,
    "title": "Routing quiz",
    "type": "quiz",
    "due_at": null,
    "pass_score": 60,
    "instructions": "Answer every question.",
    "questions": [
      {
        "id": "q1",
        "type": "multiple_choice",
        "prompt": "Which option is an HTTP method?",
        "points": 3,
        "options": [{"id": "a", "text": "GET"}, {"id": "b", "text": "JSON"}]
      }
    ]
  }
}
```

Written questions use `type=written` and `options=[]`. Submit multiple-choice option IDs or written text using the corresponding question IDs. [Task submissions guide](step-5-submissions.md)

### Check errors

| Status | Example |
| --- | --- |
| 401 | Read without a session. |
| 403 | Read with a missing or revoked enrollment, an unpublished course, or an ineligible account. |
| 404 | Use a deleted or missing record, or a lesson, resource, or task ID under the wrong parent. |
| 422 | Request a list with `page=0` or `per_page=101`. |

## Full code

These snapshots include the learner endpoints, shared policy checks, route wiring, and focused tests.

### `server/app/Policies/EnrollmentPolicy.php`

```php
<?php

namespace App\Policies;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\User;

class EnrollmentPolicy
{
    public function learn(User $user): bool
    {
        return $user->status === 'active' && in_array($user->role, ['student', 'instructor'], true);
    }

    public function create(User $user, Course $course): bool
    {
        return $this->learn($user) && ! $course->trashed()
            && $course->status === 'published' && $course->instructor_id !== $user->id;
    }

    public function review(User $user, Course $course): bool
    {
        return ! $course->trashed() && $user->can('view', $course);
    }

    public function accessContent(User $user, Course $course): bool
    {
        return $this->create($user, $course)
            && $course->enrollments()->where('student_id', $user->id)
                ->whereIn('status', ['active', 'completed'])->whereNull('revoked_at')->exists();
    }

    public function view(User $user, Enrollment $enrollment): bool
    {
        return ($this->learn($user) && $enrollment->student_id === $user->id)
            || $this->review($user, $enrollment->course);
    }

    public function update(User $user, Enrollment $enrollment): bool
    {
        return $user->status === 'active' && $user->role === 'admin' && ! $enrollment->course->trashed();
    }
}
```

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
        return $user->can('accessContent', [Enrollment::class, $course]);
    }

    public function review(User $user, Enrollment $enrollment): bool
    {
        return ! $enrollment->course->trashed() && $user->can('view', $enrollment->course);
    }
}
```

### `server/app/Policies/SubmissionPolicy.php`

```php
<?php

namespace App\Policies;

use App\Models\Enrollment;
use App\Models\Submission;
use App\Models\Task;
use App\Models\User;

class SubmissionPolicy
{
    public function participate(User $user, Task $task): bool
    {
        $lesson = $task->lesson;
        $course = $lesson->course;

        return ! $task->trashed() && ! $lesson->trashed()
            && $user->can('accessContent', [Enrollment::class, $course]);
    }

    public function review(User $user, Task $task): bool
    {
        return ! $task->trashed() && $user->can('view', $task);
    }

    public function view(User $user, Submission $submission): bool
    {
        return $this->review($user, $submission->task)
            || ($submission->student_id === $user->id && $this->participate($user, $submission->task));
    }

    public function update(User $user, Submission $submission): bool
    {
        return $this->review($user, $submission->task);
    }
}
```

### `server/app/Http/Requests/CourseContent/ViewCourseContentRequest.php`

```php
<?php

namespace App\Http\Requests\CourseContent;

use App\Models\Enrollment;
use Illuminate\Foundation\Http\FormRequest;

class ViewCourseContentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('accessContent', [Enrollment::class, $this->route('course')]);
    }
}
```

### `server/app/Http/Requests/CourseContent/IndexCourseContentRequest.php`

```php
<?php

namespace App\Http\Requests\CourseContent;

class IndexCourseContentRequest extends ViewCourseContentRequest
{
    public function rules(): array
    {
        return [
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
        ];
    }
}
```

### `server/app/Http/Resources/CourseContent/LearnerLessonResource.php`

```php
<?php

namespace App\Http\Resources\CourseContent;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LearnerLessonResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $detail = $request->routeIs('student.courses.lessons.show');

        return [
            'id' => $this->id,
            'course_id' => $this->course_id,
            'title' => $this->title,
            'position' => $this->position,
            'youtube_id' => $this->when($detail, $this->youtube_id),
            'content' => $this->when($detail, $this->content),
        ];
    }
}
```

### `server/app/Http/Resources/CourseContent/LearnerLinkResource.php`

```php
<?php

namespace App\Http\Resources\CourseContent;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LearnerLinkResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'lesson_id' => $this->lesson_id,
            'title' => $this->title,
            'file_url' => $this->file_url,
        ];
    }
}
```

### `server/app/Http/Resources/CourseContent/LearnerTaskResource.php`

```php
<?php

namespace App\Http\Resources\CourseContent;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LearnerTaskResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $detail = $request->routeIs('student.courses.lessons.tasks.show');

        return [
            'id' => $this->id,
            'lesson_id' => $this->lesson_id,
            'title' => $this->title,
            'type' => $this->type,
            'due_at' => $this->due_at?->toISOString(),
            'pass_score' => $this->pass_score,
            'instructions' => $this->when($detail, $this->instructions),
            'questions' => $this->when($detail, fn () => $this->visibleQuestions()),
        ];
    }

    private function visibleQuestions(): array
    {
        if ($this->type !== 'quiz') {
            return [];
        }

        return array_map(fn (array $question) => [
            'id' => $question['id'],
            'type' => $question['type'],
            'prompt' => $question['prompt'],
            'points' => $question['points'],
            'options' => array_map(fn (array $option) => [
                'id' => $option['id'],
                'text' => $option['text'],
            ], $question['options'] ?? []),
        ], $this->questions ?? []);
    }
}
```

### `server/app/Http/Controllers/CourseContent/LearnerLessonController.php`

```php
<?php

namespace App\Http\Controllers\CourseContent;

use App\Http\Controllers\Controller;
use App\Http\Requests\CourseContent\IndexCourseContentRequest;
use App\Http\Requests\CourseContent\ViewCourseContentRequest;
use App\Http\Resources\CourseContent\LearnerLessonResource;
use App\Models\Course;
use App\Models\Lesson;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class LearnerLessonController extends Controller
{
    public function index(IndexCourseContentRequest $request, Course $course): AnonymousResourceCollection
    {
        $lessons = $course->lessons()->orderBy('position')->orderBy('id')
            ->paginate($request->integer('per_page', 15))->withQueryString();

        return LearnerLessonResource::collection($lessons);
    }

    public function show(ViewCourseContentRequest $request, Course $course, Lesson $lesson): LearnerLessonResource
    {
        return new LearnerLessonResource($lesson);
    }
}
```

### `server/app/Http/Controllers/CourseContent/LearnerResourceController.php`

```php
<?php

namespace App\Http\Controllers\CourseContent;

use App\Http\Controllers\Controller;
use App\Http\Requests\CourseContent\IndexCourseContentRequest;
use App\Http\Requests\CourseContent\ViewCourseContentRequest;
use App\Http\Resources\CourseContent\LearnerLinkResource;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\Resource;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class LearnerResourceController extends Controller
{
    public function index(IndexCourseContentRequest $request, Course $course, Lesson $lesson): AnonymousResourceCollection
    {
        $resources = $lesson->resources()->orderBy('id')
            ->paginate($request->integer('per_page', 15))->withQueryString();

        return LearnerLinkResource::collection($resources);
    }

    public function show(
        ViewCourseContentRequest $request,
        Course $course,
        Lesson $lesson,
        Resource $resource
    ): LearnerLinkResource {
        return new LearnerLinkResource($resource);
    }
}
```

### `server/app/Http/Controllers/CourseContent/LearnerTaskController.php`

```php
<?php

namespace App\Http\Controllers\CourseContent;

use App\Http\Controllers\Controller;
use App\Http\Requests\CourseContent\IndexCourseContentRequest;
use App\Http\Requests\CourseContent\ViewCourseContentRequest;
use App\Http\Resources\CourseContent\LearnerTaskResource;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\Task;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class LearnerTaskController extends Controller
{
    public function index(IndexCourseContentRequest $request, Course $course, Lesson $lesson): AnonymousResourceCollection
    {
        $tasks = $lesson->tasks()->orderBy('id')
            ->paginate($request->integer('per_page', 15))->withQueryString();

        return LearnerTaskResource::collection($tasks);
    }

    public function show(ViewCourseContentRequest $request, Course $course, Lesson $lesson, Task $task): LearnerTaskResource
    {
        return new LearnerTaskResource($task);
    }
}
```

### `server/routes/api/student.php`

```php
<?php

use App\Http\Controllers\Submission\SubmissionController;
use App\Http\Controllers\CourseContent\LearnerLessonController;
use App\Http\Controllers\CourseContent\LearnerResourceController;
use App\Http\Controllers\CourseContent\LearnerTaskController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Enrollment\EnrollmentController;
use App\Http\Controllers\Progress\LessonProgressController;
use App\Http\Controllers\Order\OrderController;
use App\Http\Controllers\Review\LearnerReviewController;
use App\Http\Controllers\Review\ReviewReportController;

Route::prefix('student')->name('student.')->group(function () {
    Route::middleware('cache.headers:private;no_store')->group(function () {
        Route::apiResource('courses.lessons', LearnerLessonController::class)->only(['index', 'show'])->scoped();
        Route::apiResource('courses.lessons.resources', LearnerResourceController::class)->only(['index', 'show'])->scoped();
        Route::apiResource('courses.lessons.tasks', LearnerTaskController::class)->only(['index', 'show'])->scoped();
    });
    Route::post('courses/{course}/checkout', [OrderController::class, 'checkout'])->name('courses.checkout');
    Route::get('orders', [OrderController::class, 'mine'])->name('orders.index');
    Route::get('orders/{order}', [OrderController::class, 'showMine'])->name('orders.show');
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

### `server/tests/Feature/CourseContent/CourseContentTest.php`

```php
<?php

namespace Tests\Feature\CourseContent;

use App\Models\Category;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CourseContentTest extends TestCase
{
    use RefreshDatabase;

    public function test_enrolled_learners_can_read_paginated_lessons_and_resource_links(): void
    {
        [$course, $lesson, $learner] = $this->scenario();
        $later = $course->lessons()->create(['title' => 'Later lesson', 'position' => 3]);
        $earlier = $course->lessons()->create(['title' => 'Earlier lesson', 'position' => 1]);
        $link = $lesson->resources()->create(['title' => 'Worksheet', 'file_url' => 'https://example.com/sheet.pdf']);
        $this->signInAs($learner);

        $url = "/api/student/courses/{$course->id}/lessons";
        $firstPage = $this->getJson("$url?per_page=1")->assertOk()
            ->assertJsonPath('data.0.id', $earlier->id)->assertJsonPath('meta.total', 3)
            ->assertJsonMissingPath('data.0.youtube_id')->assertJsonMissingPath('data.0.content');
        $this->assertStringContainsString('no-store', $firstPage->headers->get('Cache-Control'));
        $this->getJson("$url?per_page=1&page=3")->assertOk()->assertJsonPath('data.0.id', $later->id);

        $detail = "$url/{$lesson->id}";
        $this->getJson($detail)->assertOk()->assertJsonPath('data.content', 'Lesson body')
            ->assertJsonPath('data.youtube_id', 'dQw4w9WgXcQ');
        $this->getJson("$detail/resources")->assertOk()->assertJsonPath('data.0.id', $link->id)
            ->assertJsonPath('meta.total', 1);
        $this->getJson("$detail/resources/{$link->id}")->assertOk()
            ->assertJsonPath('data.file_url', 'https://example.com/sheet.pdf');

        foreach ([$url, "$detail/resources", "$detail/tasks"] as $list) {
            $this->getJson("$list?page=0&per_page=101")->assertUnprocessable()
                ->assertJsonValidationErrors(['page', 'per_page']);
        }
    }

    public function test_task_details_show_prompts_and_options_without_grading_data(): void
    {
        [$course, $lesson, $learner] = $this->scenario();
        $quiz = $lesson->tasks()->create([
            'title' => 'Quiz', 'type' => 'quiz', 'instructions' => 'Answer every question.',
            'pass_score' => 60, 'due_at' => now()->subDay(),
            'questions' => [
                ['id' => 'q1', 'type' => 'multiple_choice', 'prompt' => 'Choose a verb.', 'points' => 3,
                    'correct_option_id' => 'get', 'grading_hint' => 'Private',
                    'options' => [['id' => 'get', 'text' => 'GET', 'correct' => true], ['id' => 'json', 'text' => 'JSON']]],
                ['id' => 'q2', 'type' => 'written', 'prompt' => 'Explain a route.', 'points' => 1],
            ],
        ]);
        $assignment = $lesson->tasks()->create([
            'title' => 'Assignment', 'type' => 'assignment', 'instructions' => 'Share your write-up.',
        ]);
        $url = "/api/student/courses/{$course->id}/lessons/{$lesson->id}/tasks";

        $this->signInAs($learner)->getJson($url)->assertOk()->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.type', 'quiz')->assertJsonMissingPath('data.0.questions');
        $this->getJson("$url/{$quiz->id}")->assertOk()
            ->assertJsonPath('data.instructions', 'Answer every question.')
            ->assertJsonPath('data.pass_score', 60)
            ->assertJsonPath('data.questions.0.options.0.id', 'get')
            ->assertJsonPath('data.questions.1.options', [])
            ->assertJsonMissingPath('data.questions.0.correct_option_id')
            ->assertJsonMissingPath('data.questions.0.grading_hint')
            ->assertJsonMissingPath('data.questions.0.options.0.correct');
        $this->getJson("$url/{$assignment->id}")->assertOk()
            ->assertJsonPath('data.instructions', 'Share your write-up.')
            ->assertJsonPath('data.questions', []);
    }

    public function test_content_requires_an_eligible_enrollment_and_a_published_course(): void
    {
        [$course, $lesson, $learner, $owner] = $this->scenario();
        $url = "/api/student/courses/{$course->id}/lessons/{$lesson->id}";
        $enrollment = $course->enrollments()->where('student_id', $learner->id)->sole();
        $this->getJson($url)->assertUnauthorized();

        $unverified = User::factory()->unverified()->create();
        $suspended = User::factory()->create(['status' => 'suspended']);
        foreach ([$owner, $unverified, $suspended, User::factory()->create(['role' => 'admin'])] as $blocked) {
            $course->enrollments()->create(['student_id' => $blocked->id]);
            $this->signInAs($blocked)->getJson($url)->assertForbidden();
        }
        $this->signInAs(User::factory()->create())->getJson($url)->assertForbidden();

        $this->signInAs($learner)->getJson($url)->assertOk();
        $enrollment->update(['status' => 'revoked', 'revoked_at' => now()]);
        $this->getJson($url)->assertForbidden();
        $this->getJson("$url/resources")->assertForbidden();
        $this->getJson("$url/tasks")->assertForbidden();

        $enrollment->update(['status' => 'completed', 'completed_at' => now(), 'revoked_at' => null]);
        $this->getJson($url)->assertOk();
        $otherInstructor = User::factory()->create(['role' => 'instructor']);
        $course->enrollments()->create(['student_id' => $otherInstructor->id]);
        $this->signInAs($otherInstructor)->getJson($url)->assertOk();

        $course->update(['status' => 'archived']);
        $this->getJson($url)->assertForbidden();
    }

    public function test_nested_scoping_and_soft_deletes_protect_every_content_type(): void
    {
        [$course, $lesson, $learner, $owner] = $this->scenario();
        $otherCourse = $owner->courses()->create([
            'title' => 'Other course', 'slug' => 'other-course', 'status' => 'published',
            'category_id' => $course->category_id, 'description' => 'Other',
        ]);
        $otherLesson = $otherCourse->lessons()->create(['title' => 'Other lesson', 'position' => 1]);
        $link = $otherLesson->resources()->create(['title' => 'Other resource', 'file_url' => 'https://example.com/link']);
        $otherTask = $otherLesson->tasks()->create(['title' => 'Other task', 'type' => 'assignment']);
        $task = $lesson->tasks()->create(['title' => 'Deleted task', 'type' => 'assignment']);
        $task->delete();

        $this->signInAs($learner);
        $lessons = "/api/student/courses/{$course->id}/lessons";
        $detail = "$lessons/{$lesson->id}";
        $this->getJson("$lessons/{$otherLesson->id}")->assertNotFound();
        $this->getJson("$lessons/{$otherLesson->id}/resources")->assertNotFound();
        $this->getJson("$detail/resources/{$link->id}")->assertNotFound();
        $this->getJson("$detail/tasks/{$otherTask->id}")->assertNotFound();
        $this->getJson("$detail/tasks/{$task->id}")->assertNotFound();
        $this->getJson("$detail/tasks")->assertOk()->assertJsonCount(0, 'data');

        $lesson->delete();
        $this->getJson("$detail/resources")->assertNotFound();
        $this->getJson($lessons)->assertOk()->assertJsonCount(0, 'data');
        $course->delete();
        $this->getJson($lessons)->assertNotFound();
    }

    private function scenario(): array
    {
        $category = Category::create(['name' => 'Development', 'slug' => 'development']);
        $owner = User::factory()->create(['role' => 'instructor']);
        $course = $owner->courses()->create([
            'title' => 'Laravel', 'slug' => 'laravel', 'status' => 'published',
            'category_id' => $category->id, 'description' => 'Course description',
        ]);
        $lesson = $course->lessons()->create([
            'title' => 'Lesson', 'position' => 2, 'youtube_id' => 'dQw4w9WgXcQ', 'content' => 'Lesson body',
        ]);
        $learner = User::factory()->create();
        $course->enrollments()->create(['student_id' => $learner->id]);

        return [$course, $lesson, $learner, $owner];
    }

    private function signInAs(User $user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->actingAs($user, 'web');
    }
}
```
