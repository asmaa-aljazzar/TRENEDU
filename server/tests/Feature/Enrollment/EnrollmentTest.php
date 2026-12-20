<?php

namespace Tests\Feature\Enrollment;

use App\Models\Category;
use App\Models\Course;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class EnrollmentTest extends TestCase
{
    use RefreshDatabase;

    public function test_free_enrollment_is_idempotent_and_protected_fields_are_rejected(): void
    {
        [$course, $student] = $this->scenario();
        $this->actingAs($student, 'web');
        $url = '/api/student/courses/'.$course->id.'/enrollments';
        $response = $this->postJson($url, [])->assertCreated()->assertJsonPath('data.status', 'active')
            ->assertJsonPath('data.order_id', null)->assertJsonPath('data.student_id', $student->id);
        $id = $response->json('data.id');
        $response->assertHeader('Location', route('student.enrollments.show', $id));
        $this->postJson($url, [])->assertOk()->assertJsonPath('data.id', $id);
        $this->assertDatabaseCount('enrollments', 1);
        $this->postJson($url, ['student_id' => 999, 'order_id' => 1, 'status' => 'completed'])
            ->assertUnprocessable()->assertJsonValidationErrors(['student_id', 'order_id', 'status']);
        $this->getJson('/api/student/enrollments/'.$id)->assertOk();
    }

    public function test_paid_enrollment_requires_a_matching_completed_unrefunded_order(): void
    {
        [$course, $student] = $this->scenario('25.00');
        $this->actingAs($student, 'web');
        $url = '/api/student/courses/'.$course->id.'/enrollments';
        $this->postJson($url, [])->assertConflict();
        $order = $course->orders()->create(['student_id' => $student->id, 'amount' => 25,
            'platform_fee' => 5, 'instructor_earning' => 20, 'status' => 'pending']);
        $this->postJson($url, [])->assertConflict();
        $order->update(['status' => 'completed', 'completed_at' => now(), 'refunded_at' => now()]);
        $this->postJson($url, [])->assertConflict();
        $order->update(['refunded_at' => null, 'student_id' => User::factory()->create()->id]);
        $this->postJson($url, [])->assertConflict();
        $order->update(['student_id' => $student->id]);
        $this->postJson($url, [])->assertCreated()->assertJsonPath('data.order_id', $order->id);
    }

    public function test_learner_lists_are_private_paginated_and_retain_deleted_course_history(): void
    {
        [$course, $student] = $this->scenario();
        $mine = $course->enrollments()->create(['student_id' => $student->id]);
        $other = $course->enrollments()->create(['student_id' => User::factory()->create()->id]);
        $this->actingAs($student, 'web')->getJson('/api/student/enrollments?per_page=1')
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $mine->id)->assertJsonPath('meta.total', 1);
        $this->getJson('/api/student/enrollments/'.$other->id)->assertForbidden();
        $this->getJson('/api/student/enrollments?per_page=101&page=0&status=bad')->assertUnprocessable();
        $course->delete();
        $this->getJson('/api/student/enrollments/'.$mine->id)->assertOk()->assertJsonPath('data.course.deleted', true);
    }

    public function test_instructor_reads_only_owned_course_enrollments_and_cannot_change_access(): void
    {
        [$course, $student, $owner] = $this->scenario();
        $enrollment = $course->enrollments()->create(['student_id' => $student->id]);
        $url = '/api/instructor/courses/'.$course->id.'/enrollments';
        $this->actingAs($owner, 'web')->getJson($url)->assertOk()->assertJsonCount(1, 'data');
        $this->getJson($url.'/'.$enrollment->id)->assertOk()->assertJsonMissingPath('data.order_id');
        $this->patchJson($url.'/'.$enrollment->id, ['status' => 'revoked'])->assertStatus(405);
        $other = User::factory()->create(['role' => 'instructor']);
        $other->instructorProfile()->create(['approval_status' => 'approved']);
        $this->app['auth']->forgetGuards();
        $this->actingAs($other, 'web')->getJson($url)->assertForbidden();
        $this->getJson($url.'/'.$enrollment->id)->assertForbidden();
        $this->getJson(str_replace('/instructor/', '/admin/', $url))->assertForbidden();
    }

    public function test_learner_list_shows_course_cover_and_progress_for_current_lessons(): void
    {
        [$course, $student] = $this->scenario();
        $course->update(['cover_image' => 'catalog/courses/laravel.webp']);
        $enrollment = $course->enrollments()->create(['student_id' => $student->id]);
        $completed = $course->lessons()->create(['title' => 'Starter lesson', 'position' => 1]);
        $course->lessons()->create(['title' => 'Next lesson', 'position' => 2]);
        $deleted = $course->lessons()->create(['title' => 'Removed lesson', 'position' => 3]);
        $enrollment->lessonProgress()->create(['lesson_id' => $completed->id, 'completed_at' => now()]);
        $enrollment->lessonProgress()->create(['lesson_id' => $deleted->id, 'completed_at' => now()]);
        $deleted->delete();

        $this->actingAs($student, 'web')->getJson('/api/student/enrollments')
            ->assertOk()
            ->assertJsonPath('data.0.course.cover_url', asset('catalog/courses/laravel.webp'))
            ->assertJsonPath('data.0.course.category_name', 'Development')
            ->assertJsonPath('data.0.progress.total_lessons', 2)
            ->assertJsonPath('data.0.progress.completed_lessons', 1);
    }

    public function test_admin_revocation_blocks_submissions_and_restoration_preserves_progress(): void
    {
        [$course, $student] = $this->scenario();
        $enrollment = $course->enrollments()->create(['student_id' => $student->id]);
        $lesson = $course->lessons()->create(['title' => 'Lesson', 'position' => 1]);
        $task = $lesson->tasks()->create(['title' => 'Assignment', 'type' => 'assignment']);
        $progress = $enrollment->lessonProgress()->create(['lesson_id' => $lesson->id, 'completed_at' => now()]);
        $admin = User::factory()->create(['role' => 'admin']);
        $url = '/api/admin/courses/'.$course->id.'/enrollments/'.$enrollment->id;
        $this->actingAs($admin, 'web')->patchJson($url, ['status' => 'revoked'])->assertOk()->assertJsonPath('data.status', 'revoked');
        $this->assertNotNull($enrollment->fresh()->revoked_at);
        $this->app['auth']->forgetGuards();
        $this->actingAs($student, 'web')->postJson('/api/student/courses/'.$course->id.'/enrollments', [])->assertConflict();
        $this->postJson(
            '/api/student/courses/'.$course->id.'/lessons/'.$lesson->id.'/tasks/'.$task->id.'/submissions',
            ['answers' => ['text' => 'Work']]
        )->assertForbidden();
        $this->app['auth']->forgetGuards();
        $course->update(['price' => '25.00']);
        $this->actingAs($admin, 'web')->patchJson($url, ['status' => 'active'])->assertOk()->assertJsonPath('data.revoked_at', null);
        $this->patchJson($url, ['status' => 'completed'])->assertOk();
        $this->assertNotNull($enrollment->fresh()->completed_at);
        $this->assertNotNull($progress->fresh()->completed_at);
        $this->patchJson($url, ['status' => 'invalid'])->assertUnprocessable();
        $this->patchJson($url, ['status' => 'active', 'student_id' => 999])->assertUnprocessable();
    }

    public function test_paid_access_cannot_be_restored_after_refund_without_another_completed_order(): void
    {
        [$course, $student] = $this->scenario('25.00');
        $order = $course->orders()->create(['student_id' => $student->id, 'amount' => 25, 'platform_fee' => 5,
            'instructor_earning' => 20, 'status' => 'refunded', 'completed_at' => now(), 'refunded_at' => now()]);
        $enrollment = $course->enrollments()->create(['student_id' => $student->id, 'order_id' => $order->id,
            'status' => 'revoked', 'revoked_at' => now()]);
        $url = '/api/admin/courses/'.$course->id.'/enrollments/'.$enrollment->id;
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web')->patchJson($url, ['status' => 'active'])->assertConflict();
        $replacement = $course->orders()->create(['student_id' => $student->id, 'amount' => 25, 'platform_fee' => 5,
            'instructor_earning' => 20, 'status' => 'completed', 'completed_at' => now()]);
        $this->patchJson($url, ['status' => 'active'])->assertOk()->assertJsonPath('data.order_id', $replacement->id);
        $this->assertDatabaseHas('orders', ['id' => $order->id, 'status' => 'refunded']);
    }

    public function test_publication_roles_account_state_and_parent_binding_are_enforced(): void
    {
        [$course, $student, $owner] = $this->scenario();
        $url = '/api/student/courses/'.$course->id.'/enrollments';
        $this->postJson($url, [])->assertUnauthorized();
        $this->actingAs(User::factory()->unverified()->create(), 'web')->postJson($url, [])->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->actingAs($owner, 'web')->postJson($url, [])->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->actingAs($student, 'web');
        $course->update(['status' => 'draft']);
        $this->postJson($url, [])->assertForbidden();
        $course->update(['status' => 'published']);
        $this->postJson('/api/student/courses/99999/enrollments', [])->assertNotFound();
        $mine = $course->enrollments()->create(['student_id' => $student->id]);
        $otherCourse = Course::create(['instructor_id' => $owner->id, 'category_id' => $course->category_id,
            'title' => 'Other', 'slug' => 'other', 'description' => 'Other']);
        $this->app['auth']->forgetGuards();
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web')
            ->getJson('/api/admin/courses/'.$otherCourse->id.'/enrollments/'.$mine->id)->assertNotFound();
        $course->delete();
        $this->getJson('/api/admin/courses/'.$course->id.'/enrollments')->assertNotFound();
    }

    public function test_instructors_can_enroll_as_learners_and_csrf_is_required(): void
    {
        [$course] = $this->scenario();
        $learner = User::factory()->create(['role' => 'instructor']);
        $this->app['env'] = 'local';
        $this->actingAs($learner, 'web')->withHeader('Origin', 'http://localhost:5173');
        $url = '/api/student/courses/'.$course->id.'/enrollments';
        $this->withSession(['_token' => 'known'])->postJson($url, [])->assertStatus(419);
        $this->withSession(['_token' => 'known'])->withHeader('X-CSRF-TOKEN', 'known')->postJson($url, [])->assertCreated();
    }

    private function scenario(string $price = '0.00'): array
    {
        $owner = User::factory()->create(['role' => 'instructor']);
        $owner->instructorProfile()->create(['approval_status' => 'approved']);
        $category = Category::create(['name' => 'Development', 'slug' => 'development']);
        $course = $owner->courses()->create(['category_id' => $category->id, 'title' => 'Laravel',
            'slug' => 'laravel', 'description' => 'Learn Laravel', 'status' => 'published', 'price' => $price])->refresh();

        return [$course, User::factory()->create(), $owner];
    }
}
