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
        $this->assertNotNull($task->lesson->lessonProgress()->sole()->completed_at);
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
        $this->assertNotNull($task->lesson->lessonProgress()->sole()->completed_at);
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
