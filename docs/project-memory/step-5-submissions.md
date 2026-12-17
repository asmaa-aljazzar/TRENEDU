# Task submissions API

This feature adds immutable student attempts and instructor/admin grading for the existing quiz and assignment tasks. It uses the current submissions schema and requires no migration or new package.

## Defaults and permissions

Students need an active account, verified email, and an active/completed course enrollment with no revoked_at timestamp. The course must be published and the course, lesson and task must be nondeleted. Instructors enrolled in another instructor's course can use the student prefix as learners. Course owners cannot submit to their own course, and admin accounts do not submit student attempts.

Students can create, list and show their own attempts. Course instructors with approved profiles can list/show attempts and grade manual assessments in their own courses. Active admins have the same review/grading access across courses. Instructor/admin review is available regardless of course publication state while all parents remain nondeleted. All routes inherit the existing auth:sanctum, active and verified middleware. Policy methods enforce enrollment, ownership and grading access.

Attempts are separate records. They cannot be edited or deleted through student endpoints. Repeat attempts are unlimited before the optional deadline. Attempt numbers start at 1 for each student/task and are assigned by the server. Parent rows, the task and the enrollment are locked while accepting an attempt, coordinating with the existing task-edit locks. Future enrollment revocation should lock the enrollment row as well.

Automatic grading applies to quizzes containing only multiple-choice questions. The score is the percentage of earned question points, rounded to the nearest integer. Incorrect choices earn zero. Assignments and quizzes containing written questions start submitted with grade=null and await a manual overall percentage grade. Instructors/admins may revise manual grades. Automatically calculated quiz grades return 409 if a manager attempts to replace them. passed is null before grading and otherwise compares grade against the task's pass_score.

Student IDs, attempts, timestamps, status and automatic grades come from the server. Quiz answer keys and task question structures are never embedded in submission responses. AI feedback generation is a future feature. Assignment file_url values are HTTP/HTTPS links, with a maximum of 2048 characters. This API stores the link and does not upload or download files.

Stored history is retained when parents are soft-deleted, although these nested endpoints return 404 for deleted parents. Revoked enrollment or an unpublished course removes learner access to these management-independent learner routes. Manager access remains governed by course ownership and parent visibility.

## Commands and file responsibilities

Run these equivalent scaffolding commands from server using PHP 8.4.1+. The application files already exist.

```powershell
php artisan make:controller Submission/SubmissionController --api
php artisan make:request Submission/StoreSubmissionRequest
php artisan make:request Submission/IndexSubmissionRequest
php artisan make:request Submission/GradeSubmissionRequest
php artisan make:resource Submission/SubmissionResource
php artisan make:policy SubmissionPolicy --model=Submission
php artisan make:test Submission/SubmissionTest
php artisan route:list --path=submissions
php artisan test --filter=SubmissionTest
```

| Path relative to server | Purpose |
| --- | --- |
| app/Policies/SubmissionPolicy.php | Learner enrollment and instructor/admin permissions, discovered by Laravel convention. |
| app/Http/Requests/Submission/StoreSubmissionRequest.php | Structural validation, protected fields and task-specific answer validation against the locked task. |
| app/Http/Requests/Submission/IndexSubmissionRequest.php | Role/context authorization and pagination. |
| app/Http/Requests/Submission/GradeSubmissionRequest.php | Manager authorization and 0–100 integer grade validation. |
| app/Http/Resources/Submission/SubmissionResource.php | Explicit attempt response with answers, grade, pass result and timestamps. |
| app/Http/Controllers/Submission/SubmissionController.php | Scoped queries, transactions, numbering, automatic scoring and manual grading. |
| routes/api/student.php | Learner index/store/show resource routes. |
| routes/api/instructor.php and routes/api/admin.php | Manager index/show/update resource routes. |
| routes/api.php | Includes student routes inside the existing authenticated route group. |
| tests/Feature/Submission/SubmissionTest.php | Integration coverage. |

## Routes

All three role prefixes use nested course, lesson, task and submission IDs. Scoped route binding checks the full chain.

| Role prefix | Method | Path after prefix | Result |
| --- | --- | --- | --- |
| /api/student | POST | /courses/{course}/lessons/{lesson}/tasks/{task}/submissions | 201 with a new attempt |
| /api/student | GET | /courses/{course}/lessons/{lesson}/tasks/{task}/submissions | 200 with own attempts |
| /api/student | GET | /courses/{course}/lessons/{lesson}/tasks/{task}/submissions/{submission} | 200 with own attempt |
| /api/instructor or /api/admin | GET | /courses/{course}/lessons/{lesson}/tasks/{task}/submissions | 200 with task attempts |
| /api/instructor or /api/admin | GET | /courses/{course}/lessons/{lesson}/tasks/{task}/submissions/{submission} | 200 with attempt |
| /api/instructor or /api/admin | PUT or PATCH | /courses/{course}/lessons/{lesson}/tasks/{task}/submissions/{submission} | 200 with manually graded attempt |

Lists sort by ID ascending, default to 15 rows per page and accept per_page from 1 to 100 and a positive page number. Student lists always filter by the authenticated user's ID. There is no attempt deletion endpoint, and managers do not create attempts on students' behalf.

## API testing setup

Use http://localhost:8000 as the base URL. Authenticate using [the Breeze/Sanctum setup](step-4-authentication.md). Preserve the session cookie and initialize GET /sanctum/csrf-cookie before writes. All requests send Accept application/json and Origin http://localhost:5173. JSON writes send Content-Type application/json and X-XSRF-TOKEN containing the URL-decoded cookie token. Refresh cookies when switching accounts.

Create a course, lesson and quiz/assignment through their existing APIs, publish the course as admin, and use an enrolled, verified test student. An enrollment HTTP API has not been implemented yet. For development test fixtures, enrollment can be created through Tinker using the existing model after checking the student and course IDs.

```powershell
php artisan tinker
```

```php
App\Models\Enrollment::firstOrCreate(['student_id' => 4, 'course_id' => 1]);
```

This fixture shortcut is for development data. Paid enrollment creation will later depend on confirmed payment. Existing task questions/IDs are defined by the instructor. The future student curriculum endpoint will need to expose sanitized task prompts and options.

### Submit a multiple-choice quiz

POST `/api/student/courses/1/lessons/2/tasks/3/submissions`

```json
{"answers":{"q1":"b","q2":"a"}}
```

For a quiz with q1 worth 1 point, q2 worth 3 points, and correct option a for both, expected 201 is shown below. Actual IDs and times vary. Location points to the new learner show URL.

```json
{"data":{"id":1,"task_id":3,"student_id":4,"attempt_number":1,"answers":{"q1":"b","q2":"a"},"file_url":null,"grade":75,"status":"graded","passed":true,"submitted_at":"2026-12-17T12:00:00.000000Z","graded_at":"2026-12-17T12:00:00.000000Z"}}
```

Every question must be answered once using its ID. Multiple-choice values are option IDs from that question. Written question values are nonempty text. Unknown/missing question IDs, invalid options and quiz file links return 422. Each answer is limited to 20000 characters, with at most 100 answers.

### Submit an assignment or mixed quiz

POST `/api/student/courses/1/lessons/2/tasks/5/submissions`

```json
{"answers":{"text":"My assignment explanation."},"file_url":"https://example.com/my-assignment.pdf"}
```

Assignments accept answers.text, file_url, or both. Unknown assignment answer keys are rejected. Expected 201 is shown below.

```json
{"data":{"id":2,"task_id":5,"student_id":4,"attempt_number":1,"answers":{"text":"My assignment explanation."},"file_url":"https://example.com/my-assignment.pdf","grade":null,"status":"submitted","passed":null,"submitted_at":"2026-12-17T12:00:00.000000Z","graded_at":null}}
```

For a mixed quiz, POST an answers object such as {"q1":"a","q2":"My written explanation"} to that quiz's submissions collection. Expected 201 also has status=submitted and grade=null. A manager assigns the overall percentage later.

### List and show

GET `/api/student/courses/1/lessons/2/tasks/3/submissions?per_page=15&page=1` has no body and returns 200 with a data array containing only the caller's attempts, plus Laravel links and meta pagination. Empty lists return data=[] and meta.total=0.

GET `/api/student/courses/1/lessons/2/tasks/3/submissions/1` has no body and returns 200 with the same submission resource shown above.

Instructors use `/api/instructor/courses/1/lessons/2/tasks/3/submissions` or its item URL to review all attempts in their own task. Admins use the matching `/api/admin/...` URLs. No request body is needed for these GET requests.

### Grade a manual assessment

PATCH `/api/instructor/courses/1/lessons/2/tasks/5/submissions/2`

```json
{"grade":85}
```

PUT accepts the same grade body. Admins can use the corresponding admin URL. Expected 200 is shown below.

```json
{"data":{"id":2,"task_id":5,"student_id":4,"attempt_number":1,"answers":{"text":"My assignment explanation."},"file_url":"https://example.com/my-assignment.pdf","grade":85,"status":"graded","passed":true,"submitted_at":"2026-12-17T12:00:00.000000Z","graded_at":"2026-12-17T13:00:00.000000Z"}}
```

The pass result above assumes pass_score=60. Submitted answers and ownership are immutable. Manual feedback is not accepted because the current schema has only an AI-feedback field. Students have no grading route.

### Errors

Guests receive 401. Unauthorized actors, other students' attempts, revoked/missing enrollment and unpublished-course learner access receive 403. Missing, deleted or mismatched nested parents receive 404. Unsupported methods, such as learner PATCH, return 405. Automatic-grade replacement returns 409. Stale CSRF state returns 419. Invalid answers, protected submission fields, invalid grades or a passed deadline return 422 with field errors.

```json
{"message":"The submission deadline has passed.","errors":{"task":["The submission deadline has passed."]}}
```

## Verification and full source

Tests cover weighted scoring, failed scores, attempt numbering, protected grades, manual grading/regrading, mixed quizzes, question/option validation, deadlines, revoked/completed enrollment, verification, publication, student isolation, manager ownership, nested binding, deleted tasks, instructor participation as a learner and CSRF. Tests use SQLite in memory. Live MySQL concurrency and browser operation remain unverified.

The following snapshots contain the complete implementation and route wiring. No application database migration is required.

[Postman request examples](../../server/tests/Postman/TRENEDU-submissions.postman_collection.json) are available. Choose the assignment or quiz creation request for the current task type. The collection has not been run through Postman CLI.

### server/app/Policies/SubmissionPolicy.php

```php
<?php

namespace App\Policies;

use App\Models\Submission;
use App\Models\Task;
use App\Models\User;

class SubmissionPolicy
{
    public function participate(User $user, Task $task): bool
    {
        $lesson = $task->lesson;
        $course = $lesson->course;

        return $user->status === 'active'
            && in_array($user->role, ['student', 'instructor'], true)
            && ! $task->trashed() && ! $lesson->trashed() && ! $course->trashed()
            && $course->status === 'published'
            && $course->instructor_id !== $user->id
            && $course->enrollments()->where('student_id', $user->id)
                ->whereIn('status', ['active', 'completed'])->whereNull('revoked_at')->exists();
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

### server/app/Http/Requests/Submission/IndexSubmissionRequest.php

```php
<?php

namespace App\Http\Requests\Submission;

use App\Models\Submission;
use Illuminate\Foundation\Http\FormRequest;

class IndexSubmissionRequest extends FormRequest
{
    public function authorize(): bool
    {
        $ability = $this->routeIs('student.*') ? 'participate' : 'review';

        return $this->user()->can($ability, [Submission::class, $this->route('task')]);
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

### server/app/Http/Requests/Submission/StoreSubmissionRequest.php

```php
<?php

namespace App\Http\Requests\Submission;

use App\Models\Submission;
use App\Models\Task;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\ValidationException;

class StoreSubmissionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('participate', [Submission::class, $this->route('task')]);
    }

    public function rules(): array
    {
        return [
            'answers' => ['sometimes', 'nullable', 'array', 'max:100'],
            'answers.*' => ['required', 'string', 'max:20000'],
            'file_url' => ['sometimes', 'nullable', 'string', 'url:http,https', 'max:2048'],
            'student_id' => ['prohibited'],
            'task_id' => ['prohibited'],
            'attempt_number' => ['prohibited'],
            'grade' => ['prohibited'],
            'status' => ['prohibited'],
            'ai_feedback' => ['prohibited'],
            'submitted_at' => ['prohibited'],
            'graded_at' => ['prohibited'],
        ];
    }

    public function dataFor(Task $task): array
    {
        $data = $this->safe()->only(['answers', 'file_url']);
        $answers = $data['answers'] ?? [];
        $errors = [];

        if ($task->type === 'assignment') {
            if (array_diff(array_keys($answers), ['text']) !== []) {
                $errors['answers'] = 'Assignment answers support only the text field.';
            }
            if ((! isset($answers['text']) || trim($answers['text']) === '') && empty($data['file_url'])) {
                $errors['answers'] = 'Provide assignment text or a file URL.';
            }
        } else {
            $questions = $task->questions ?? [];
            if ($questions === []) {
                $errors['answers'] = 'This quiz has no questions.';
            }
            if (! empty($data['file_url'])) {
                $errors['file_url'] = 'Quiz submissions cannot include a file URL.';
            }
            $ids = array_column($questions, 'id');
            if (array_diff(array_keys($answers), $ids) !== [] || count($answers) !== count($questions)) {
                $errors['answers'] = 'Answer every question using its question ID, without extra IDs.';
            }
            foreach ($questions as $question) {
                $answer = $answers[$question['id']] ?? null;
                if (! is_string($answer) || trim($answer) === '') {
                    $errors['answers.'.$question['id']] = 'An answer is required.';
                } elseif ($question['type'] === 'multiple_choice'
                    && ! in_array($answer, array_column($question['options'], 'id'), true)) {
                    $errors['answers.'.$question['id']] = 'Choose an option belonging to this question.';
                }
            }
        }

        if ($errors !== []) {
            throw ValidationException::withMessages($errors);
        }

        return $data;
    }
}
```

### server/app/Http/Requests/Submission/GradeSubmissionRequest.php

```php
<?php

namespace App\Http\Requests\Submission;

use Illuminate\Foundation\Http\FormRequest;

class GradeSubmissionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('submission'));
    }

    public function rules(): array
    {
        return ['grade' => ['required', 'integer', 'between:0,100']];
    }
}
```

### server/app/Http/Resources/Submission/SubmissionResource.php

```php
<?php

namespace App\Http\Resources\Submission;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SubmissionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'task_id' => $this->task_id,
            'student_id' => $this->student_id,
            'attempt_number' => $this->attempt_number,
            'answers' => $this->answers,
            'file_url' => $this->file_url,
            'grade' => $this->grade,
            'status' => $this->status,
            'passed' => $this->grade === null ? null : $this->grade >= $this->task->pass_score,
            'submitted_at' => $this->submitted_at?->toISOString(),
            'graded_at' => $this->graded_at?->toISOString(),
        ];
    }
}
```

### server/app/Http/Controllers/Submission/SubmissionController.php

```php
<?php

namespace App\Http\Controllers\Submission;

use App\Http\Controllers\Controller;
use App\Http\Requests\Submission\GradeSubmissionRequest;
use App\Http\Requests\Submission\IndexSubmissionRequest;
use App\Http\Requests\Submission\StoreSubmissionRequest;
use App\Http\Resources\Submission\SubmissionResource;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\Submission;
use App\Models\Task;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class SubmissionController extends Controller
{
    public function index(IndexSubmissionRequest $request, Course $course, Lesson $lesson, Task $task): AnonymousResourceCollection
    {
        $query = $task->submissions()->with('task')->orderBy('id');
        if ($request->routeIs('student.*')) {
            $query->where('student_id', $request->user()->id);
        }

        return SubmissionResource::collection($query->paginate($request->integer('per_page', 15))->withQueryString());
    }

    public function store(StoreSubmissionRequest $request, Course $course, Lesson $lesson, Task $task): JsonResponse
    {
        $submission = DB::transaction(function () use ($request, $course, $lesson, $task): Submission {
            $locked = $this->lockTask($course, $lesson, $task);
            $locked->lesson->course->enrollments()->where('student_id', $request->user()->id)->lockForUpdate()->first();
            Gate::authorize('participate', [Submission::class, $locked]);

            if ($locked->due_at !== null && $locked->due_at->isPast()) {
                throw ValidationException::withMessages(['task' => ['The submission deadline has passed.']]);
            }

            $data = $request->dataFor($locked);
            $attempt = (int) $locked->submissions()->where('student_id', $request->user()->id)->max('attempt_number') + 1;
            abort_if($attempt > 4294967295, 409, 'The maximum attempt number has been reached.');
            $grade = null;

            if ($this->isAutomaticQuiz($locked)) {
                $earned = 0;
                $total = 0;
                foreach ($locked->questions as $question) {
                    $total += $question['points'];
                    if ($data['answers'][$question['id']] === $question['correct_option_id']) {
                        $earned += $question['points'];
                    }
                }
                $grade = (int) round(100 * $earned / $total);
            }

            return $locked->submissions()->create([
                ...$data,
                'student_id' => $request->user()->id,
                'attempt_number' => $attempt,
                'grade' => $grade,
                'status' => $grade === null ? 'submitted' : 'graded',
                'submitted_at' => now(),
                'graded_at' => $grade === null ? null : now(),
            ]);
        });

        return (new SubmissionResource($submission->refresh()->load('task')))->response()->setStatusCode(201)
            ->header('Location', route('student.courses.lessons.tasks.submissions.show', [$course, $lesson, $task, $submission]));
    }

    public function show(Request $request, Course $course, Lesson $lesson, Task $task, Submission $submission): SubmissionResource
    {
        $ability = $request->routeIs('student.*') ? 'participate' : 'review';
        Gate::authorize($ability, [Submission::class, $task]);
        if ($request->routeIs('student.*')) {
            abort_unless($submission->student_id === $request->user()->id, 403);
        }
        Gate::authorize('view', $submission);

        return new SubmissionResource($submission->load('task'));
    }

    public function update(GradeSubmissionRequest $request, Course $course, Lesson $lesson, Task $task, Submission $submission): SubmissionResource
    {
        $updated = DB::transaction(function () use ($request, $course, $lesson, $task, $submission): Submission {
            $parent = $this->lockTask($course, $lesson, $task);
            $locked = $parent->submissions()->lockForUpdate()->findOrFail($submission->id);
            $locked->setRelation('task', $parent);
            Gate::authorize('update', $locked);
            abort_if($this->isAutomaticQuiz($parent), 409, 'Automatic quiz grades cannot be manually changed.');
            $locked->grade = $request->integer('grade');
            $locked->status = 'graded';
            $locked->graded_at = now();
            $locked->save();

            return $locked;
        });

        return new SubmissionResource($updated->refresh()->load('task'));
    }

    private function isAutomaticQuiz(Task $task): bool
    {
        return $task->type === 'quiz' && ! empty($task->questions)
            && collect($task->questions)->every(fn (array $question) => $question['type'] === 'multiple_choice');
    }

    private function lockTask(Course $course, Lesson $lesson, Task $task): Task
    {
        $lockedCourse = Course::query()->lockForUpdate()->findOrFail($course->id);
        $lockedLesson = $lockedCourse->lessons()->lockForUpdate()->findOrFail($lesson->id);
        $lockedLesson->setRelation('course', $lockedCourse);
        $lockedTask = $lockedLesson->tasks()->lockForUpdate()->findOrFail($task->id);
        $lockedTask->setRelation('lesson', $lockedLesson);

        return $lockedTask;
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
    require __DIR__.'/api/student.php';
});
```

### server/routes/api/student.php

```php
<?php

use App\Http\Controllers\Submission\SubmissionController;
use Illuminate\Support\Facades\Route;

Route::prefix('student')->name('student.')->group(function () {
    Route::apiResource('courses.lessons.tasks.submissions', SubmissionController::class)
        ->only(['index', 'store', 'show'])->scoped();
});
```

### server/routes/api/instructor.php

```php
<?php

use App\Http\Controllers\Course\CourseController;
use App\Http\Controllers\Lesson\LessonController;
use App\Http\Controllers\Lesson\ResourceController;
use App\Http\Controllers\Lesson\TaskController;
use App\Models\Course;
use App\Http\Controllers\Submission\SubmissionController;
use Illuminate\Support\Facades\Route;

Route::prefix('instructor')->name('instructor.')->can('teach', Course::class)->group(function () {
    Route::apiResource('courses', CourseController::class);
    Route::apiResource('courses.lessons', LessonController::class)->scoped();
    Route::apiResource('courses.lessons.resources', ResourceController::class)->scoped();
    Route::apiResource('courses.lessons.tasks', TaskController::class)->scoped();
    Route::apiResource('courses.lessons.tasks.submissions', SubmissionController::class)
        ->only(['index', 'show', 'update'])->scoped();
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
use App\Http\Controllers\Lesson\TaskController;
use App\Http\Controllers\Submission\SubmissionController;

Route::prefix('admin')->name('admin.')->middleware('admin')->group(function () {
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

### server/tests/Feature/Submission/SubmissionTest.php

```php
<?php

namespace Tests\Feature\Submission;

use App\Models\Category;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SubmissionTest extends TestCase
{
    use RefreshDatabase;

    public function test_multiple_choice_is_weighted_scored_and_attempts_are_server_numbered(): void
    {
        [$task, $student, $owner] = $this->scenario('quiz');
        $url = $this->url($task);
        $this->actingAs($student, 'web');
        $response = $this->postJson($url, ['answers' => ['q1' => 'b', 'q2' => 'a']])->assertCreated()
            ->assertJsonPath('data.grade', 75)->assertJsonPath('data.status', 'graded')
            ->assertJsonPath('data.passed', true)->assertJsonPath('data.attempt_number', 1)
            ->assertJsonMissingPath('data.task')->assertJsonMissingPath('data.questions');
        $id = $response->json('data.id');
        $response->assertHeader('Location', route(
            'student.courses.lessons.tasks.submissions.show',
            [$task->lesson->course, $task->lesson, $task, $id]
        ));
        $this->postJson($url, ['answers' => ['q1' => 'b', 'q2' => 'b']])->assertCreated()
            ->assertJsonPath('data.grade', 0)->assertJsonPath('data.passed', false)->assertJsonPath('data.attempt_number', 2);
        $this->postJson($url, ['answers' => ['q1' => 'a', 'q2' => 'a'], 'grade' => 100, 'attempt_number' => 50])
            ->assertUnprocessable()->assertJsonValidationErrors(['grade', 'attempt_number']);
        $this->app['auth']->forgetGuards();
        $this->actingAs($owner, 'web')->patchJson($this->url($task, 'instructor').'/'.$id, ['grade' => 20])->assertConflict();
    }

    public function test_assignment_requires_text_or_link_and_can_be_manually_graded_by_owner_and_admin(): void
    {
        [$task, $student, $owner] = $this->scenario();
        $url = $this->url($task);
        $this->actingAs($student, 'web');
        $this->postJson($url, [])->assertUnprocessable()->assertJsonValidationErrors('answers');
        $response = $this->postJson($url, ['answers' => ['text' => 'My assignment'],
            'file_url' => 'https://example.com/assignment.pdf'])->assertCreated()
            ->assertJsonPath('data.grade', null)->assertJsonPath('data.status', 'submitted')->assertJsonPath('data.passed', null);
        $id = $response->json('data.id');
        $this->patchJson($url.'/'.$id, ['grade' => 100])->assertStatus(405);
        $this->app['auth']->forgetGuards();
        $this->actingAs($owner, 'web')->patchJson($this->url($task, 'instructor').'/'.$id, ['grade' => 85])
            ->assertOk()->assertJsonPath('data.grade', 85)->assertJsonPath('data.status', 'graded');
        $this->patchJson($this->url($task, 'instructor').'/'.$id, ['grade' => 101])
            ->assertUnprocessable()->assertJsonValidationErrors('grade');
        $this->app['auth']->forgetGuards();
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web')
            ->patchJson($this->url($task, 'admin').'/'.$id, ['grade' => 50])->assertOk()->assertJsonPath('data.passed', false);
        $this->assertNotNull($task->submissions()->findOrFail($id)->graded_at);
    }

    public function test_mixed_quizzes_await_manual_grading_and_answer_ids_are_validated(): void
    {
        [$task, $student] = $this->scenario('quiz');
        $questions = $task->questions;
        $questions[1] = ['id' => 'q2', 'type' => 'written', 'prompt' => 'Explain', 'points' => 3];
        $task->update(['questions' => $questions]);
        $this->actingAs($student, 'web');
        $url = $this->url($task);
        foreach ([['q1' => 'bad', 'q2' => 'Explanation'], ['q1' => 'a'], ['q1' => 'a', 'q2' => 'Text', 'extra' => 'no']] as $answers) {
            $this->postJson($url, ['answers' => $answers])->assertUnprocessable();
        }
        $this->postJson($url, ['answers' => ['q1' => 'a', 'q2' => 'Explanation']])->assertCreated()
            ->assertJsonPath('data.grade', null)->assertJsonPath('data.status', 'submitted');
    }

    public function test_deadlines_enrollment_and_publication_control_student_access(): void
    {
        [$task, $student] = $this->scenario();
        $url = $this->url($task);
        $this->getJson($url)->assertUnauthorized();
        $unverified = User::factory()->unverified()->create();
        $this->actingAs($unverified, 'web')->postJson($url, ['answers' => ['text' => 'Text']])->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->actingAs($student, 'web');
        $task->update(['due_at' => now()->subMinute()]);
        $this->postJson($url, ['answers' => ['text' => 'Late']])->assertUnprocessable()->assertJsonValidationErrors('task');
        $task->update(['due_at' => null]);
        $enrollment = $task->lesson->course->enrollments()->where('student_id', $student->id)->firstOrFail();
        $enrollment->update(['status' => 'revoked', 'revoked_at' => now()]);
        $this->postJson($url, ['answers' => ['text' => 'Revoked']])->assertForbidden();
        $enrollment->update(['status' => 'completed', 'revoked_at' => null]);
        $this->postJson($url, ['answers' => ['text' => 'Completed learner']])->assertCreated();
        $task->lesson->course->update(['status' => 'draft']);
        $this->getJson($url)->assertForbidden();
    }

    public function test_student_lists_and_show_are_private_and_managers_can_review_course_attempts(): void
    {
        [$task, $student, $owner] = $this->scenario();
        $other = User::factory()->create();
        $task->lesson->course->enrollments()->create(['student_id' => $other->id]);
        $mine = $task->submissions()->create(['student_id' => $student->id, 'answers' => ['text' => 'Mine']]);
        $theirs = $task->submissions()->create(['student_id' => $other->id, 'answers' => ['text' => 'Private']]);
        $this->actingAs($student, 'web')->getJson($this->url($task))->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $mine->id);
        $this->getJson($this->url($task).'?student_id='.$other->id)->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $mine->id);
        $this->getJson($this->url($task).'/'.$theirs->id)->assertForbidden();
        $this->getJson($this->url($task).'?per_page=101&page=0')->assertUnprocessable();
        $this->app['auth']->forgetGuards();
        $this->actingAs($owner, 'web')->getJson($this->url($task, 'instructor'))->assertOk()->assertJsonCount(2, 'data');
        $this->getJson($this->url($task, 'instructor').'/'.$theirs->id)->assertOk();
        $outsider = User::factory()->create(['role' => 'instructor']);
        $outsider->instructorProfile()->create(['approval_status' => 'approved']);
        $this->app['auth']->forgetGuards();
        $this->actingAs($outsider, 'web')->getJson($this->url($task, 'instructor'))->assertForbidden();
        $this->getJson($this->url($task, 'admin'))->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->actingAs(User::factory()->create(), 'web')->getJson($this->url($task))->assertForbidden();
    }

    public function test_nested_ids_and_soft_deleted_parents_are_respected(): void
    {
        [$task, $student] = $this->scenario();
        $other = $task->lesson->tasks()->create(['title' => 'Other', 'type' => 'assignment']);
        $submission = $other->submissions()->create(['student_id' => $student->id]);
        $this->actingAs($student, 'web')->getJson($this->url($task).'/'.$submission->id)->assertNotFound();
        $this->getJson(str_replace('/lessons/'.$task->lesson_id, '/lessons/99999', $this->url($task)))->assertNotFound();
        $task->delete();
        $this->getJson($this->url($task))->assertNotFound();
    }

    public function test_enrolled_instructors_can_submit_as_learners_and_writes_require_csrf(): void
    {
        [$task] = $this->scenario();
        $learner = User::factory()->create(['role' => 'instructor']);
        $task->lesson->course->enrollments()->create(['student_id' => $learner->id]);
        $this->app['env'] = 'local';
        $this->actingAs($learner, 'web')->withHeader('Origin', 'http://localhost:5173');
        $body = ['answers' => ['text' => 'My work']];
        $this->withSession(['_token' => 'known'])->postJson($this->url($task), $body)->assertStatus(419);
        $this->withSession(['_token' => 'known'])->withHeader('X-CSRF-TOKEN', 'known')
            ->postJson($this->url($task), $body)->assertCreated();
    }

    private function scenario(string $type = 'assignment'): array
    {
        $owner = User::factory()->create(['role' => 'instructor']);
        $owner->instructorProfile()->create(['approval_status' => 'approved']);
        $category = Category::create(['name' => 'Development', 'slug' => 'development']);
        $course = $owner->courses()->create(['title' => 'Laravel', 'slug' => 'laravel',
            'description' => 'Learn Laravel', 'category_id' => $category->id, 'status' => 'published']);
        $lesson = $course->lessons()->create(['title' => 'Introduction', 'position' => 1]);
        $questions = [];
        foreach (['q1' => 1, 'q2' => 3] as $id => $points) {
            $questions[] = ['id' => $id, 'type' => 'multiple_choice', 'prompt' => 'Choose A', 'points' => $points,
                'options' => [['id' => 'a', 'text' => 'A'], ['id' => 'b', 'text' => 'B']], 'correct_option_id' => 'a'];
        }
        $task = $lesson->tasks()->create(['title' => 'Task', 'type' => $type, 'questions' => $type === 'quiz' ? $questions : null])->refresh();
        $student = User::factory()->create();
        $course->enrollments()->create(['student_id' => $student->id]);

        return [$task, $student, $owner];
    }

    private function url(Task $task, string $role = 'student'): string
    {
        return '/api/'.$role.'/courses/'.$task->lesson->course_id.'/lessons/'.$task->lesson_id.'/tasks/'.$task->id.'/submissions';
    }
}
```
