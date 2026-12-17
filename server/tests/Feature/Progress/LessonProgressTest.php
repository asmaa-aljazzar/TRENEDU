<?php

namespace Tests\Feature\Progress;

use App\Models\Category;
use App\Models\Course;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LessonProgressTest extends TestCase
{
    use RefreshDatabase;

    public function test_reading_unrecorded_progress_does_not_write_and_completion_is_idempotent(): void
    {
        [$course, $lesson, $student, $enrollment] = $this->scenario();
        $this->actingAs($student, 'web');
        $url = $this->url($course, $lesson);
        $this->getJson($url)->assertOk()->assertJsonPath('data.id', null)->assertJsonPath('data.is_completed', false);
        $this->assertDatabaseCount('lesson_progress', 0);
        $response = $this->putJson($url, ['is_completed' => true])->assertCreated()->assertJsonPath('data.is_completed', true);
        $stamp = $response->json('data.completed_at');
        $response->assertHeader('Location', route('student.courses.lessons.progress.show', [$course, $lesson]));
        $this->travel(1)->hours();
        $this->putJson($url, ['is_completed' => true])->assertOk()->assertJsonPath('data.completed_at', $stamp);
        $this->assertDatabaseCount('lesson_progress', 1);
        $this->putJson($url, ['is_completed' => false])->assertOk()->assertJsonPath('data.completed_at', null);
        $this->getJson($url)->assertOk()->assertJsonPath('data.is_completed', false);
        $this->assertDatabaseCount('lesson_progress', 1);
        $this->assertSame('active', $enrollment->fresh()->status);
    }

    public function test_summary_counts_only_live_course_lessons_and_validates_pagination(): void
    {
        [$course, $lesson, $student, $enrollment] = $this->scenario();
        $second = $course->lessons()->create(['title' => 'Second', 'position' => 2]);
        $enrollment->lessonProgress()->create(['lesson_id' => $lesson->id, 'completed_at' => now()]);
        $enrollment->lessonProgress()->create(['lesson_id' => $second->id]);
        $this->actingAs($student, 'web');
        $url = '/api/student/courses/'.$course->id.'/progress';
        $this->getJson($url.'?per_page=1')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('summary.total_lessons', 2)->assertJsonPath('summary.completed_lessons', 1)
            ->assertJsonPath('summary.completion_percentage', 50)->assertJsonPath('meta.total', 2);
        $second->delete();
        $this->getJson($url)->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('summary.completion_percentage', 100);
        $this->getJson($url.'?per_page=101&page=0')->assertUnprocessable()->assertJsonValidationErrors(['per_page', 'page']);
        $this->assertDatabaseCount('lesson_progress', 2);
    }

    public function test_guests_unenrolled_revoked_and_unverified_users_cannot_write(): void
    {
        [$course, $lesson, $student, $enrollment] = $this->scenario();
        $url = $this->url($course, $lesson);
        $this->putJson($url, ['is_completed' => true])->assertUnauthorized();
        foreach ([User::factory()->create(), User::factory()->unverified()->create(),
            User::factory()->create(['status' => 'suspended'])] as $user) {
            $this->app['auth']->forgetGuards();
            $this->actingAs($user, 'web')->putJson($url, ['is_completed' => true])->assertForbidden();
        }
        $enrollment->update(['status' => 'revoked', 'revoked_at' => now()]);
        $this->app['auth']->forgetGuards();
        $this->actingAs($student, 'web')->putJson($url, ['is_completed' => true])->assertForbidden();
        $this->assertDatabaseCount('lesson_progress', 0);
    }

    public function test_other_enrollments_and_cross_course_lessons_cannot_be_targeted(): void
    {
        [$course, $lesson, $student, $enrollment, $owner] = $this->scenario();
        $otherStudent = User::factory()->create();
        $other = $course->enrollments()->create(['student_id' => $otherStudent->id]);
        $this->actingAs($student, 'web');
        $this->putJson($this->url($course, $lesson), ['is_completed' => true, 'enrollment_id' => $other->id])
            ->assertUnprocessable()->assertJsonValidationErrors('enrollment_id');
        $second = $owner->courses()->create(['title' => 'Other', 'slug' => 'other', 'description' => 'Other',
            'category_id' => $course->category_id, 'status' => 'published']);
        $wrongLesson = $second->lessons()->create(['title' => 'Other', 'position' => 1]);
        $this->getJson($this->url($course, $wrongLesson))->assertNotFound();
        $this->putJson($this->url($course, $wrongLesson), ['is_completed' => true])->assertNotFound();
        $this->putJson($this->url($course, $lesson), ['is_completed' => true, 'enrollment_id' => null])->assertCreated()
            ->assertJsonPath('data.enrollment_id', $enrollment->id);
        $this->assertDatabaseMissing('lesson_progress', ['enrollment_id' => $other->id]);
    }

    public function test_instructor_and_admin_can_read_but_only_course_owner_can_review_as_instructor(): void
    {
        [$course, $lesson, $student, $enrollment, $owner] = $this->scenario();
        $enrollment->lessonProgress()->create(['lesson_id' => $lesson->id, 'completed_at' => now()]);
        $url = '/api/instructor/courses/'.$course->id.'/enrollments/'.$enrollment->id.'/progress';
        $this->actingAs($owner, 'web')->getJson($url)->assertOk()->assertJsonPath('summary.completed_lessons', 1);
        $this->putJson($url, ['is_completed' => false])->assertStatus(405);
        $outsider = User::factory()->create(['role' => 'instructor']);
        $outsider->instructorProfile()->create(['approval_status' => 'approved']);
        $this->app['auth']->forgetGuards();
        $this->actingAs($outsider, 'web')->getJson($url)->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web')
            ->getJson(str_replace('/instructor/', '/admin/', $url))->assertOk();
        $this->app['auth']->forgetGuards();
        $this->actingAs($student, 'web')->getJson($url)->assertForbidden();
    }

    public function test_unpublished_and_deleted_parents_block_access_and_manager_enrollment_is_scoped(): void
    {
        [$course, $lesson, $student, $enrollment] = $this->scenario();
        $this->actingAs($student, 'web');
        $course->update(['status' => 'draft']);
        $this->getJson($this->url($course, $lesson))->assertForbidden();
        $course->update(['status' => 'published']);
        $lesson->delete();
        $this->getJson($this->url($course, $lesson))->assertNotFound();
        $lesson->restore();
        $course->delete();
        $this->getJson($this->url($course, $lesson))->assertNotFound();
        $this->app['auth']->forgetGuards();
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web')
            ->getJson('/api/admin/courses/99999/enrollments/'.$enrollment->id.'/progress')->assertNotFound();
    }

    public function test_validation_completed_enrollment_and_instructor_learning_are_supported(): void
    {
        [$course, $lesson, $student, $enrollment] = $this->scenario();
        $enrollment->update(['status' => 'completed', 'completed_at' => now()]);
        $this->actingAs($student, 'web');
        $url = $this->url($course, $lesson);
        $this->putJson($url, [])->assertUnprocessable()->assertJsonValidationErrors('is_completed');
        $this->putJson($url, ['is_completed' => 'yes', 'completed_at' => now()->toISOString()])
            ->assertUnprocessable()->assertJsonValidationErrors(['is_completed', 'completed_at']);
        $this->putJson($url, ['is_completed' => true])->assertCreated();
        $this->assertSame('completed', $enrollment->fresh()->status);
        $learner = User::factory()->create(['role' => 'instructor']);
        $course->enrollments()->create(['student_id' => $learner->id]);
        $this->app['auth']->forgetGuards();
        $this->actingAs($learner, 'web')->putJson($url, ['is_completed' => true])->assertCreated();
    }

    public function test_progress_writes_require_csrf(): void
    {
        [$course, $lesson, $student] = $this->scenario();
        $this->app['env'] = 'local';
        $this->actingAs($student, 'web')->withHeader('Origin', 'http://localhost:5173');
        $url = $this->url($course, $lesson);
        $this->withSession(['_token' => 'known'])->putJson($url, ['is_completed' => true])->assertStatus(419);
        $this->withSession(['_token' => 'known'])->withHeader('X-CSRF-TOKEN', 'known')
            ->putJson($url, ['is_completed' => true])->assertCreated();
    }

    private function scenario(): array
    {
        $owner = User::factory()->create(['role' => 'instructor']);
        $owner->instructorProfile()->create(['approval_status' => 'approved']);
        $category = Category::create(['name' => 'Development', 'slug' => 'development']);
        $course = $owner->courses()->create(['title' => 'Laravel', 'slug' => 'laravel', 'description' => 'Learn',
            'category_id' => $category->id, 'status' => 'published'])->refresh();
        $lesson = $course->lessons()->create(['title' => 'Introduction', 'position' => 1]);
        $student = User::factory()->create();
        $enrollment = $course->enrollments()->create(['student_id' => $student->id]);

        return [$course, $lesson, $student, $enrollment, $owner];
    }

    private function url(Course $course, $lesson): string
    {
        return '/api/student/courses/'.$course->id.'/lessons/'.$lesson->id.'/progress';
    }
}
