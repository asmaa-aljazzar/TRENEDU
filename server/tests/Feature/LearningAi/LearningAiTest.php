<?php

namespace Tests\Feature\LearningAi;

use App\Models\Course;
use App\Models\Lesson;
use App\Models\Submission;
use App\Models\Subscription;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class LearningAiTest extends TestCase
{
    use RefreshDatabase;

    private const PROVIDER = 'https://openrouter.ai/api/v1/responses';

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.openrouter.key' => 'test-key', 'services.openrouter.model' => 'openai/gpt-5.4-mini']);
        Http::preventStrayRequests();
    }

    public function test_an_owner_generates_a_quiz_for_review_and_learners_get_no_answer_key(): void
    {
        $lesson = Lesson::factory()->for(Course::factory())->create(['content' => 'Laravel routes map requests to controllers.']);
        $this->fakeOutput(['questions' => [[
            'prompt' => 'What links requests to controllers?',
            'options' => ['Factories', 'Routes', 'Seeders', 'Migrations'], 'correct_index' => 1,
        ]]]);

        $this->signIn($lesson->course->instructor);
        Subscription::factory()->premiumActive()->for($lesson->course->instructor, 'instructor')->create();
        $created = $this->postJson($this->tasks($lesson).'/generate-quiz', ['title' => 'Routing quiz', 'question_count' => 1])
            ->assertCreated()->assertJsonPath('data.is_ai_generated', true)->assertJsonPath('data.type', 'quiz')
            ->assertJsonPath('data.questions.0.correct_option_id', 'b');
        $task = $lesson->tasks()->sole();
        $created->assertHeader('Location', route('instructor.courses.lessons.tasks.show', [$lesson->course, $lesson, $task]));
        Http::assertSent(fn (Request $request): bool => $request->url() === self::PROVIDER
            && $request->hasHeader('Authorization', 'Bearer test-key') && $request['store'] === false
            && $request['model'] === 'openai/gpt-5.4-mini'
            && $request['provider'] === ['require_parameters' => true, 'data_collection' => 'deny', 'sort' => 'latency']
            && $request['text']['format']['strict'] === true
            && json_decode($request['input'], true)['source'] === $lesson->content);

        $lesson->course->update(['status' => 'published', 'published_at' => now()]);
        $student = User::factory()->create();
        $lesson->course->enrollments()->create(['student_id' => $student->id]);
        $this->signIn($student);
        $learner = $this->tasks($lesson, 'student').'/'.$task->id;
        $this->getJson($learner)->assertOk()->assertJsonMissingPath('data.questions.0.correct_option_id');
        $this->postJson($learner.'/submissions', ['answers' => ['q1' => 'b']])->assertCreated()
            ->assertJsonPath('data.grade', 100);
    }

    public function test_generation_validates_access_source_and_output_before_creating_tasks(): void
    {
        $lesson = Lesson::factory()->for(Course::factory())->create(['content' => null]);
        $url = $this->tasks($lesson).'/generate-quiz';
        $data = ['title' => 'Quiz', 'question_count' => 1];

        $this->postJson($url, $data)->assertUnauthorized();
        $this->signIn(User::factory()->approvedInstructor()->create());
        $this->postJson($url, $data)->assertForbidden();
        $this->signIn($lesson->course->instructor);
        $this->postJson($url, ['title' => 'Quiz', 'question_count' => 11])->assertUnprocessable();
        $this->postJson($url, $data)->assertUnprocessable()->assertJsonValidationErrors('source_text');
        Http::assertNothingSent();

        $this->fakeOutput(['questions' => [[
            'prompt' => 'Question', 'options' => ['A', 'B', 'C', ' a '], 'correct_index' => 0,
        ]]]);
        $this->signIn(User::factory()->create(['role' => 'admin']));
        $this->postJson($this->tasks($lesson, 'admin').'/generate-quiz', $data + ['source_text' => 'Example transcript'])
            ->assertStatus(502);
        $this->assertDatabaseCount('tasks', 0);
    }

    public function test_grading_assistance_combines_written_and_objective_points_and_keeps_final_grade_manual(): void
    {
        $task = Task::factory()->quiz(true)->create();
        $submission = Submission::factory()->for($task)->create();
        $this->fakeOutput(['earned_points' => 2, 'feedback' => 'Include an assertion for the response status.']);
        $url = $this->submission($submission);

        $this->signIn(User::factory()->approvedInstructor()->create());
        $this->postJson($url.'/suggest-grade')->assertForbidden();
        Http::assertNothingSent();
        $this->signIn($task->lesson->course->instructor);
        $this->postJson($url.'/suggest-grade')->assertOk()->assertJsonPath('data.ai_suggested_grade', 80)
            ->assertJsonPath('data.status', 'submitted')->assertJsonPath('data.grade', null)
            ->assertJsonPath('data.graded_at', null)->assertJsonPath('data.ai_feedback', 'Include an assertion for the response status.');
        $this->postJson($url.'/suggest-grade')->assertOk();
        Http::assertSentCount(1);
        Http::assertSent(function (Request $request): bool {
            $input = json_decode($request['input'], true);

            return array_keys($input) === ['instructions', 'written_responses', 'maximum_points']
                && count($input['written_responses']) === 1 && $input['maximum_points'] === 3;
        });

        $this->getJson($url)->assertOk()->assertJsonPath('data.ai_suggested_grade', 80);
        $this->patchJson($url, ['grade' => 72])->assertOk()->assertJsonPath('data.grade', 72);
        $this->postJson($url.'/suggest-grade')->assertConflict();
        $this->signIn($submission->student);
        $this->getJson($this->submission($submission, 'student'))->assertOk()->assertJsonPath('data.grade', 72)
            ->assertJsonMissingPath('data.ai_feedback')->assertJsonMissingPath('data.ai_suggested_grade');
    }

    public function test_admin_grading_rejects_wrong_parents_and_attachments_before_provider_work(): void
    {
        $submission = Submission::factory()->create(['file_url' => 'https://example.test/file']);
        $other = Submission::factory()->create();
        $this->signIn(User::factory()->create(['role' => 'admin']));

        $wrong = $this->tasks($other->task->lesson, 'admin').'/'.$other->task_id.'/submissions/'.$submission->id;
        $this->postJson($wrong.'/suggest-grade')->assertNotFound();
        $this->postJson($this->submission($submission, 'admin').'/suggest-grade')
            ->assertUnprocessable()->assertJsonValidationErrors('submission');
        Http::assertNothingSent();
    }

    public function test_a_grade_recorded_while_ai_is_running_takes_precedence(): void
    {
        $submission = Submission::factory()->create();
        Http::fake([self::PROVIDER => function () use ($submission) {
            $submission->update(['grade' => 90, 'status' => 'graded', 'graded_at' => now()]);

            return Http::response($this->providerOutput(['earned_points' => 10, 'feedback' => 'Late suggestion']));
        }]);
        $this->signIn($submission->task->lesson->course->instructor);
        $this->postJson($this->submission($submission).'/suggest-grade')->assertConflict();
        $this->assertSame(90, $submission->fresh()->grade);
        $this->assertNull($submission->fresh()->ai_suggested_grade);
    }

    public function test_assignment_assistance_handles_unconfigured_unavailable_and_invalid_provider_responses(): void
    {
        $submission = Submission::factory()->create();
        $url = $this->submission($submission, 'admin').'/suggest-grade';
        $this->signIn(User::factory()->create(['role' => 'admin']));
        config(['services.openrouter.key' => '']);
        $this->postJson($url)->assertConflict();
        Http::assertNothingSent();
        config(['services.openrouter.key' => 'test-key']);
        Http::fake([self::PROVIDER => Http::sequence()->pushStatus(429)
            ->push($this->providerOutput(['earned_points' => 101, 'feedback' => 'Invalid points']))
            ->push($this->providerOutput(['earned_points' => 74, 'feedback' => 'Explain the result.']))]);
        $this->postJson($url)->assertStatus(429);
        $this->postJson($url)->assertStatus(502);
        $this->assertNull($submission->fresh()->ai_feedback);
        $this->postJson($url)->assertOk()->assertJsonPath('data.ai_suggested_grade', 74);
    }

    private function fakeOutput(array $data): void
    {
        Http::fake([self::PROVIDER => Http::response($this->providerOutput($data))]);
    }

    private function providerOutput(array $data): array
    {
        return ['status' => 'completed', 'output' => [
            ['type' => 'message', 'content' => [['type' => 'output_text', 'text' => json_encode($data)]]],
        ]];
    }

    private function signIn(User $user): void
    {
        $this->app['auth']->forgetGuards();
        $this->actingAs($user, 'web');
    }

    private function tasks(Lesson $lesson, string $role = 'instructor'): string
    {
        return "/api/{$role}/courses/{$lesson->course_id}/lessons/{$lesson->id}/tasks";
    }

    private function submission(Submission $submission, string $role = 'instructor'): string
    {
        return $this->tasks($submission->task->lesson, $role).'/'.$submission->task_id.'/submissions/'.$submission->id;
    }
}
