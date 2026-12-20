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

    public function test_course_lessons_show_only_the_signed_in_learners_completion_and_latest_visit(): void
    {
        [$course, $lesson, $learner] = $this->scenario();
        $next = $course->lessons()->create(['title' => 'Next lesson', 'position' => 3]);
        $enrollment = $course->enrollments()->where('student_id', $learner->id)->firstOrFail();
        $other = User::factory()->create();
        $otherEnrollment = $course->enrollments()->create(['student_id' => $other->id]);
        $otherEnrollment->lessonProgress()->create(['lesson_id' => $next->id, 'completed_at' => now()]);
        $enrollment->lessonProgress()->create(['lesson_id' => $lesson->id, 'completed_at' => now()]);
        $url = "/api/student/courses/{$course->id}/lessons";

        $this->signInAs($learner);
        $this->getJson("$url/{$lesson->id}")->assertOk();
        $this->assertNull($enrollment->fresh()->last_viewed_lesson_id);
        $this->putJson("$url/{$lesson->id}/visit")->assertNoContent();
        $this->putJson("$url/{$next->id}/visit")->assertNoContent();
        $this->getJson("$url?per_page=1")->assertOk()
            ->assertJsonPath('data.0.is_completed', true)->assertJsonPath('data.0.is_last_viewed', false);
        $this->getJson("$url?per_page=1&page=2")->assertOk()
            ->assertJsonPath('data.0.is_completed', false)->assertJsonPath('data.0.is_last_viewed', true);
        $this->assertNull($otherEnrollment->fresh()->last_viewed_lesson_id);

        $this->signInAs($other);
        $this->getJson($url)->assertOk()
            ->assertJsonPath('data.0.is_completed', false)->assertJsonPath('data.1.is_last_viewed', false);
        $this->signInAs(User::factory()->create())->putJson("$url/{$lesson->id}/visit")->assertForbidden();

        $this->signInAs($learner);
        $next->delete();
        $this->putJson("$url/{$next->id}/visit")->assertNotFound();
        $this->getJson($url)->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.is_last_viewed', false);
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
        $this->putJson("$lessons/{$otherLesson->id}/visit")->assertNotFound();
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
