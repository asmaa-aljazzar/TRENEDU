# Student dashboard API

The dashboard gives React one private response with the learner's recent accessible courses, progress in each course, and upcoming tasks across all accessible courses.

## Artisan commands

Run from `server` with the PHP executable used by this checkout. The scaffolds already exist. The dashboard uses existing enrollments, lessons, progress records, tasks, and submissions.

```powershell
rtk proxy php artisan make:request Dashboard/ShowStudentDashboardRequest
rtk proxy php artisan make:controller Dashboard/StudentDashboardController
rtk proxy php artisan make:resource Dashboard/StudentDashboardResource
rtk proxy php artisan make:resource Dashboard/DashboardCourseResource
rtk proxy php artisan make:resource Dashboard/DashboardTaskResource
rtk proxy php artisan make:test Dashboard/StudentDashboardTest
rtk proxy php artisan route:list --name=student.dashboard
rtk proxy php artisan test --filter=StudentDashboardTest
```

## Files

| File under `server` | Purpose |
| --- | --- |
| `app/Http/Requests/Dashboard/ShowStudentDashboardRequest.php` | Authorizes learners and validates preview limits and the task window. |
| `app/Http/Controllers/Dashboard/StudentDashboardController.php` | Fetches eligible enrollments, progress counts, and upcoming tasks for the signed-in user. |
| `app/Http/Resources/Dashboard/StudentDashboardResource.php` | Groups the course and task arrays in the dashboard response. |
| `app/Http/Resources/Dashboard/DashboardCourseResource.php` | Formats enrollment and course summaries with lesson completion counts. |
| `app/Http/Resources/Dashboard/DashboardTaskResource.php` | Formats task deadlines and the course and lesson IDs used for navigation. |
| `app/Models/Enrollment.php`, `app/Policies/EnrollmentPolicy.php` | Reuse the active or completed, unrevoked enrollment rule. |
| `routes/api/student.php` | Registers the authenticated dashboard route with private, no-store responses. |
| `tests/Feature/Dashboard/StudentDashboardTest.php` | Exercises authorization, progress calculations, deadlines, and preview limits. |

## Dashboard rules

- Active verified students can access their own dashboard. Active instructors can use it as learners in other instructors' courses. The dashboard uses the signed-in account and rejects a supplied `student_id`.
- Course previews include published, nondeleted courses with an active or completed, unrevoked enrollment. They are sorted by most recent enrollment first, then by enrollment ID descending. Revoked and unavailable courses can still appear in the separate enrollment history.
- Progress counts live lessons in the enrollment's course. A lesson is complete if that enrollment has a progress row with `completed_at` set. Courses with no lessons show 0%. The percentage is rounded to a whole number.
- Upcoming tasks have a deadline from the request time through the end of the requested window, inclusive. They belong to a live lesson and task in an accessible course. Tasks with any submission by the signed-in learner are treated as already submitted, even if the learner can choose to retry. Tasks with no deadline or an elapsed deadline are omitted.
- Tasks are sorted by earliest deadline, then by task ID ascending. The scan covers all accessible courses, including courses outside the course preview. The totals in `meta` count eligible matches before the preview limits.

## Route

| Method | URL | Success |
| --- | --- | --- |
| GET | `/api/student/dashboard` | Course progress and upcoming tasks under `data`, with totals and window timestamps under `meta`, `200` |

| Query parameter | Range | Default |
| --- | --- | --- |
| `course_limit` | 1–50 | 10 |
| `task_limit` | 1–50 | 10 |
| `due_within_days` | 1–90 | 14 |

For complete course history and individual items, see the [enrollment API](step-5-enrollments.md), [lesson progress API](step-5-progress.md), and [course content API](step-5-course-content.md).

## API testing examples

Use `http://localhost:8000`. Call `GET /sanctum/csrf-cookie` and `POST /login` as an eligible learner and retain the cookies. For the dashboard read send `Accept: application/json` and `Origin: http://localhost:5173`. The dashboard request has no body. [Authentication guide](step-4-authentication.md)

### Load the dashboard

`GET /api/student/dashboard?course_limit=5&task_limit=6&due_within_days=7`

Expect `200` with `Cache-Control: no-store, private`. This example shows one enrolled course with one of two live lessons complete and one outstanding task due within seven days. IDs and timestamps vary.

```json
{
  "data": {
    "enrolled_courses": [
      {
        "enrollment_id": 8,
        "status": "active",
        "enrolled_at": "2026-12-17T12:00:00.000000Z",
        "completed_at": null,
        "course": {"id": 1, "title": "Laravel Basics", "slug": "laravel-basics"},
        "progress": {"total_lessons": 2, "completed_lessons": 1, "completion_percentage": 50}
      }
    ],
    "upcoming_tasks": [
      {
        "id": 4,
        "title": "Routing quiz",
        "type": "quiz",
        "due_at": "2026-12-19T15:00:00.000000Z",
        "lesson": {"id": 2, "title": "Routing"},
        "course": {"id": 1, "title": "Laravel Basics"}
      }
    ]
  },
  "meta": {
    "enrolled_courses_total": 1,
    "upcoming_tasks_total": 1,
    "course_limit": 5,
    "task_limit": 6,
    "as_of": "2026-12-17T13:00:00.000000Z",
    "upcoming_through": "2026-12-24T13:00:00.000000Z"
  }
}
```

### Verify empty results and errors

- Sign in as a verified student without eligible enrollments. Expect `200` with both arrays empty and both totals at zero.
- Submit the sample task through the [submission API](step-5-submissions.md) and reload the dashboard. The task is removed from `upcoming_tasks` and its total.
- As an admin, revoke the learner's enrollment, then reload as the learner. Expect the course and its tasks to disappear from the dashboard.
- With no authenticated session, expect `401`. As an unverified student, suspended user, or admin, expect `403`.
- Send `GET /api/student/dashboard?course_limit=0&task_limit=51&due_within_days=91&student_id=8`. Expect `422` with field errors.

## Full code

These snapshots contain the implementation, authorization, route, and tests.

### `server/app/Http/Requests/Dashboard/ShowStudentDashboardRequest.php`

```php
<?php

namespace App\Http\Requests\Dashboard;

use App\Models\Enrollment;
use Illuminate\Foundation\Http\FormRequest;

class ShowStudentDashboardRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('learn', Enrollment::class);
    }

    public function rules(): array
    {
        return [
            'course_limit' => ['sometimes', 'integer', 'between:1,50'],
            'task_limit' => ['sometimes', 'integer', 'between:1,50'],
            'due_within_days' => ['sometimes', 'integer', 'between:1,90'],
            'student_id' => ['missing'],
        ];
    }
}
```

### `server/app/Http/Controllers/Dashboard/StudentDashboardController.php`

```php
<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Http\Requests\Dashboard\ShowStudentDashboardRequest;
use App\Http\Resources\Dashboard\StudentDashboardResource;
use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\Task;
use Illuminate\Database\Eloquent\Builder;

class StudentDashboardController extends Controller
{
    public function show(ShowStudentDashboardRequest $request): StudentDashboardResource
    {
        $learnerId = $request->user()->id;
        $courseLimit = $request->integer('course_limit', 10);
        $taskLimit = $request->integer('task_limit', 10);
        $asOf = now()->toImmutable();
        $through = $asOf->addDays($request->integer('due_within_days', 14));

        $enrollments = Enrollment::query()->where('student_id', $learnerId)->allowsContent()
            ->whereHas('course', fn (Builder $course) => $course->withoutTrashed()
                ->where('status', 'published')->where('instructor_id', '<>', $learnerId));

        $courses = $this->withProgress(clone $enrollments)->with('course:id,title,slug')
            ->orderByDesc('enrolled_at')->orderByDesc('id')->limit($courseLimit)->get();

        $courseIds = (clone $enrollments)->select('enrollments.course_id');
        $upcoming = Task::query()->whereBetween('due_at', [$asOf, $through])
            ->whereHas('lesson', fn (Builder $lesson) => $lesson->withoutTrashed()->whereIn('course_id', $courseIds))
            ->whereDoesntHave('submissions', fn (Builder $submissions) => $submissions->where('student_id', $learnerId));

        $tasks = (clone $upcoming)->with(['lesson:id,course_id,title', 'lesson.course:id,title'])
            ->orderBy('due_at')->orderBy('id')->limit($taskLimit)->get(['id', 'lesson_id', 'title', 'type', 'due_at']);

        return (new StudentDashboardResource(['courses' => $courses, 'tasks' => $tasks]))->additional([
            'meta' => [
                'enrolled_courses_total' => $enrollments->count(),
                'upcoming_tasks_total' => $upcoming->count(),
                'course_limit' => $courseLimit,
                'task_limit' => $taskLimit,
                'as_of' => $asOf->toISOString(),
                'upcoming_through' => $through->toISOString(),
            ],
        ]);
    }

    private function withProgress(Builder $enrollments): Builder
    {
        return $enrollments->select('enrollments.*')
            ->addSelect([
                'total_lessons' => Lesson::query()->selectRaw('count(*)')
                    ->whereColumn('lessons.course_id', 'enrollments.course_id'),
            ])
            ->withCount([
                'lessonProgress as completed_lessons' => fn (Builder $progress) => $progress
                    ->whereNotNull('completed_at')
                    ->whereHas('lesson', fn (Builder $lesson) => $lesson->withoutTrashed()
                        ->whereColumn('lessons.course_id', 'enrollments.course_id')),
            ]);
    }
}
```

### `server/app/Http/Resources/Dashboard/StudentDashboardResource.php`

```php
<?php

namespace App\Http\Resources\Dashboard;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StudentDashboardResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'enrolled_courses' => DashboardCourseResource::collection($this->resource['courses']),
            'upcoming_tasks' => DashboardTaskResource::collection($this->resource['tasks']),
        ];
    }
}
```

### `server/app/Http/Resources/Dashboard/DashboardCourseResource.php`

```php
<?php

namespace App\Http\Resources\Dashboard;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DashboardCourseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $total = (int) $this->total_lessons;
        $completed = (int) $this->completed_lessons;

        return [
            'enrollment_id' => $this->id,
            'status' => $this->status,
            'enrolled_at' => $this->enrolled_at?->toISOString(),
            'completed_at' => $this->completed_at?->toISOString(),
            'course' => [
                'id' => $this->course->id,
                'title' => $this->course->title,
                'slug' => $this->course->slug,
            ],
            'progress' => [
                'total_lessons' => $total,
                'completed_lessons' => $completed,
                'completion_percentage' => $total === 0 ? 0 : (int) round(100 * $completed / $total),
            ],
        ];
    }
}
```

### `server/app/Http/Resources/Dashboard/DashboardTaskResource.php`

```php
<?php

namespace App\Http\Resources\Dashboard;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DashboardTaskResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'type' => $this->type,
            'due_at' => $this->due_at?->toISOString(),
            'lesson' => [
                'id' => $this->lesson->id,
                'title' => $this->lesson->title,
            ],
            'course' => [
                'id' => $this->lesson->course->id,
                'title' => $this->lesson->course->title,
            ],
        ];
    }
}
```

### `server/app/Models/Enrollment.php`

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Enrollment extends Model
{
    use HasFactory;

    protected $fillable = [
        'student_id',
        'course_id',
        'order_id',
        'status',
        'enrolled_at',
        'completed_at',
        'revoked_at',
    ];

    protected function casts(): array
    {
        return [
            'enrolled_at' => 'datetime',
            'completed_at' => 'datetime',
            'revoked_at' => 'datetime',
        ];
    }

    public function scopeAllowsContent(Builder $query): Builder
    {
        return $query->whereIn('enrollments.status', ['active', 'completed'])->whereNull('enrollments.revoked_at');
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id')->withTrashed();
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class)->withTrashed();
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function lessonProgress(): HasMany
    {
        return $this->hasMany(LessonProgress::class);
    }
}
```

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
            && $course->enrollments()->where('student_id', $user->id)->allowsContent()->exists();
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

### `server/routes/api/student.php`

```php
<?php

use App\Http\Controllers\Submission\SubmissionController;
use App\Http\Controllers\Dashboard\StudentDashboardController;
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
    Route::get('dashboard', [StudentDashboardController::class, 'show'])
        ->middleware('cache.headers:private;no_store')->name('dashboard.show');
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

### `server/tests/Feature/Dashboard/StudentDashboardTest.php`

```php
<?php

namespace Tests\Feature\Dashboard;

use App\Models\Category;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StudentDashboardTest extends TestCase
{
    use RefreshDatabase;

    private const URL = '/api/student/dashboard';

    public function test_dashboard_scopes_courses_and_computes_progress_using_live_lessons(): void
    {
        [$category, $owner, $student] = $this->fixtures();
        $course = $this->course($category, $owner, 'current');
        $enrollment = $course->enrollments()->create(['student_id' => $student->id, 'enrolled_at' => now()]);
        $done = $course->lessons()->create(['title' => 'Done', 'position' => 1]);
        $course->lessons()->create(['title' => 'Still open', 'position' => 2]);
        $deletedLesson = $course->lessons()->create(['title' => 'Deleted', 'position' => 3]);
        $deletedLesson->delete();

        $completed = $this->course($category, $owner, 'completed');
        $completed->enrollments()->create([
            'student_id' => $student->id, 'status' => 'completed', 'enrolled_at' => now()->subDay(), 'completed_at' => now(),
        ]);
        $otherCourse = $this->course($category, $owner, 'other-student');
        $otherStudent = User::factory()->create();
        $otherCourse->enrollments()->create(['student_id' => $otherStudent->id]);
        $foreignLesson = $otherCourse->lessons()->create(['title' => 'Another course', 'position' => 1]);
        foreach ([$done, $deletedLesson, $foreignLesson] as $lesson) {
            $enrollment->lessonProgress()->create(['lesson_id' => $lesson->id, 'completed_at' => now()]);
        }

        $revoked = $this->course($category, $owner, 'revoked');
        $revoked->enrollments()->create(['student_id' => $student->id, 'status' => 'revoked', 'revoked_at' => now()]);
        $archived = $this->course($category, $owner, 'archived', 'archived');
        $archived->enrollments()->create(['student_id' => $student->id]);
        $deleted = $this->course($category, $owner, 'deleted');
        $deleted->enrollments()->create(['student_id' => $student->id]);
        $deleted->delete();

        $this->signInAs($student)->getJson(self::URL)->assertOk()
            ->assertJsonPath('meta.enrolled_courses_total', 2)->assertJsonCount(2, 'data.enrolled_courses')
            ->assertJsonPath('data.enrolled_courses.0.enrollment_id', $enrollment->id)
            ->assertJsonPath('data.enrolled_courses.0.progress.total_lessons', 2)
            ->assertJsonPath('data.enrolled_courses.0.progress.completed_lessons', 1)
            ->assertJsonPath('data.enrolled_courses.0.progress.completion_percentage', 50)
            ->assertJsonPath('data.enrolled_courses.1.status', 'completed')
            ->assertJsonPath('data.enrolled_courses.1.progress.completion_percentage', 0);
    }

    public function test_upcoming_tasks_are_visible_unsubmitted_and_sorted_across_all_accessible_courses(): void
    {
        $this->travelTo(now()->startOfDay());
        [$category, $owner, $student] = $this->fixtures();
        $course = $this->course($category, $owner, 'newest');
        $course->enrollments()->create(['student_id' => $student->id, 'enrolled_at' => now()]);
        $lesson = $course->lessons()->create(['title' => 'Lesson', 'position' => 1]);
        $sameDeadline = $this->task($lesson, 'Same deadline', now()->addDay());
        $this->task($lesson, 'Overdue', now()->subSecond());
        $this->task($lesson, 'Undated', null);
        $this->task($lesson, 'Outside window', now()->addDays(2)->addSecond());
        $this->task($lesson, 'Deleted task', now()->addMinute())->delete();
        $submitted = $this->task($lesson, 'Already submitted', now()->addMinute());
        $submitted->submissions()->create(['student_id' => $student->id, 'status' => 'graded', 'grade' => 30, 'submitted_at' => now()]);
        $deletedLesson = $course->lessons()->create(['title' => 'Deleted lesson', 'position' => 2]);
        $this->task($deletedLesson, 'Hidden under deleted lesson', now()->addMinute());
        $deletedLesson->delete();

        $older = $this->course($category, $owner, 'older');
        $older->enrollments()->create([
            'student_id' => $student->id, 'status' => 'completed', 'enrolled_at' => now()->subDay(),
        ]);
        $olderLesson = $older->lessons()->create(['title' => 'Older course lesson', 'position' => 1]);
        $first = $this->task($olderLesson, 'Due now', now());
        $first->submissions()->create(['student_id' => User::factory()->create()->id, 'submitted_at' => now()]);
        $secondTie = $this->task($olderLesson, 'Second on same deadline', now()->addDay());
        $boundary = $this->task($olderLesson, 'Last included', now()->addDays(2));

        $revoked = $this->course($category, $owner, 'revoked');
        $revoked->enrollments()->create(['student_id' => $student->id, 'revoked_at' => now()]);
        $this->task($revoked->lessons()->create(['title' => 'Revoked course lesson', 'position' => 1]), 'Revoked task', now());
        $archived = $this->course($category, $owner, 'archived', 'archived');
        $archived->enrollments()->create(['student_id' => $student->id]);
        $this->task($archived->lessons()->create(['title' => 'Archived lesson', 'position' => 1]), 'Archived task', now());
        $unenrolled = $this->course($category, $owner, 'unenrolled');
        $this->task($unenrolled->lessons()->create(['title' => 'Unenrolled lesson', 'position' => 1]), 'Unenrolled task', now());

        $this->signInAs($student)->getJson(self::URL.'?course_limit=1&task_limit=4&due_within_days=2')->assertOk()
            ->assertJsonCount(1, 'data.enrolled_courses')->assertJsonPath('meta.enrolled_courses_total', 2)
            ->assertJsonPath('data.enrolled_courses.0.course.id', $course->id)
            ->assertJsonPath('meta.upcoming_tasks_total', 4)
            ->assertJsonPath('data.upcoming_tasks.0.id', $first->id)
            ->assertJsonPath('data.upcoming_tasks.0.course.id', $older->id)
            ->assertJsonPath('data.upcoming_tasks.1.id', $sameDeadline->id)
            ->assertJsonPath('data.upcoming_tasks.2.id', $secondTie->id)
            ->assertJsonPath('data.upcoming_tasks.3.id', $boundary->id)
            ->assertJsonMissingPath('data.upcoming_tasks.0.questions');
        $this->getJson(self::URL.'?task_limit=1&due_within_days=2')->assertOk()
            ->assertJsonCount(1, 'data.upcoming_tasks')->assertJsonPath('meta.upcoming_tasks_total', 4);
    }

    public function test_dashboard_authorizes_learners_and_validates_limits(): void
    {
        $this->getJson(self::URL)->assertUnauthorized();
        foreach ([User::factory()->unverified()->create(), User::factory()->create(['status' => 'suspended']),
            User::factory()->create(['role' => 'admin'])] as $blocked) {
            $this->signInAs($blocked)->getJson(self::URL)->assertForbidden();
        }

        $this->signInAs(User::factory()->create())
            ->getJson(self::URL.'?course_limit=0&task_limit=51&due_within_days=91&student_id=1')
            ->assertUnprocessable()->assertJsonValidationErrors(['course_limit', 'task_limit', 'due_within_days', 'student_id']);
        $empty = $this->getJson(self::URL)->assertOk()
            ->assertJsonCount(0, 'data.enrolled_courses')->assertJsonCount(0, 'data.upcoming_tasks')
            ->assertJsonPath('meta.enrolled_courses_total', 0)->assertJsonPath('meta.upcoming_tasks_total', 0);
        $this->assertStringContainsString('no-store', $empty->headers->get('Cache-Control'));
    }

    public function test_instructor_learners_can_read_the_dashboard_for_other_instructors_courses(): void
    {
        [$category, $owner] = $this->fixtures();
        $instructor = User::factory()->create(['role' => 'instructor']);
        $own = $this->course($category, $instructor, 'own');
        $own->enrollments()->create(['student_id' => $instructor->id]);
        $other = $this->course($category, $owner, 'other');
        $other->enrollments()->create(['student_id' => $instructor->id]);

        $this->signInAs($instructor)->getJson(self::URL)->assertOk()
            ->assertJsonPath('meta.enrolled_courses_total', 1)
            ->assertJsonPath('data.enrolled_courses.0.course.id', $other->id);
    }

    private function fixtures(): array
    {
        return [
            Category::create(['name' => 'Development', 'slug' => 'development']),
            User::factory()->create(['role' => 'instructor']),
            User::factory()->create(),
        ];
    }

    private function course(Category $category, User $owner, string $slug, string $status = 'published'): Course
    {
        return $owner->courses()->create([
            'title' => $slug, 'slug' => $slug, 'category_id' => $category->id,
            'status' => $status, 'description' => 'Course description',
        ]);
    }

    private function task(Lesson $lesson, string $title, ?\DateTimeInterface $due): Task
    {
        return $lesson->tasks()->create(['title' => $title, 'type' => 'assignment', 'due_at' => $due]);
    }

    private function signInAs(User $user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->actingAs($user, 'web');
    }
}
```
