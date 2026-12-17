<?php

namespace Tests\Feature\Lesson;

use App\Models\Category;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TaskTest extends TestCase
{
    use RefreshDatabase;

    public function test_task_crud_quiz_validation_ownership_and_submission_history(): void
    {
        $owner = User::factory()->create(['role' => 'instructor']);
        $owner->instructorProfile()->create(['approval_status' => 'approved']);
        $category = Category::create(['name' => 'Development', 'slug' => 'development']);
        $course = $owner->courses()->create(['title' => 'Laravel', 'slug' => 'laravel',
            'description' => 'Learn', 'category_id' => $category->id]);
        $lesson = $course->lessons()->create(['title' => 'Introduction', 'position' => 1]);
        $url = '/api/instructor/courses/'.$course->id.'/lessons/'.$lesson->id.'/tasks';
        $this->getJson($url)->assertUnauthorized();
        $this->actingAs($owner, 'web');
        $this->postJson($url, ['title' => 'Quiz', 'type' => 'quiz'])->assertUnprocessable()->assertJsonValidationErrors('questions');
        $questions = [['id' => 'q1', 'type' => 'multiple_choice', 'prompt' => 'Choose A', 'points' => 1,
            'options' => [['id' => 'a', 'text' => 'A'], ['id' => 'b', 'text' => 'B']], 'correct_option_id' => 'a']];
        $response = $this->postJson($url, ['title' => 'Quiz', 'type' => 'quiz', 'questions' => $questions])
            ->assertCreated()->assertJsonPath('data.questions.0.correct_option_id', 'a')->assertJsonPath('data.pass_score', 60);
        $id = $response->json('data.id');
        $this->getJson($url.'/'.$id)->assertOk();
        $this->getJson($url)->assertOk()->assertJsonCount(1, 'data');
        $questions[0]['correct_option_id'] = 'missing';
        $this->patchJson($url.'/'.$id, ['questions' => $questions])->assertUnprocessable();
        $this->patchJson($url.'/'.$id, ['type' => 'assignment'])->assertUnprocessable();
        $this->putJson($url.'/'.$id, ['title' => 'Assignment', 'type' => 'assignment', 'questions' => null])
            ->assertOk()->assertJsonPath('data.questions', null);
        $task = $lesson->tasks()->findOrFail($id);
        $student = User::factory()->create();
        $task->submissions()->create(['student_id' => $student->id]);
        $this->patchJson($url.'/'.$id, ['title' => 'Changed'])->assertConflict();
        $course->update(['status' => 'published']);
        $this->deleteJson($url.'/'.$id)->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->actingAs($student, 'web')->getJson($url.'/'.$id)->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web');
        $adminUrl = str_replace('/instructor/', '/admin/', $url);
        $this->getJson(str_replace('/lessons/'.$lesson->id, '/lessons/99999', $adminUrl).'/'.$id)->assertNotFound();
        $this->deleteJson($adminUrl.'/'.$id)->assertNoContent();
        $this->assertSoftDeleted($task);
        $this->assertDatabaseHas('submissions', ['task_id' => $id]);
        $this->getJson($adminUrl.'/'.$id)->assertNotFound();
    }
}
