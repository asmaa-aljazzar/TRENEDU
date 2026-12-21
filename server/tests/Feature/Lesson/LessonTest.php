<?php

namespace Tests\Feature\Lesson;

use App\Models\Category;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LessonTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_create_show_replace_patch_and_soft_delete_a_lesson(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $this->actingAs($instructor, 'web');
        $url = $this->url($course);
        $response = $this->postJson($url, ['title' => 'Introduction', 'position' => 1, 'id' => 999])->assertCreated()
            ->assertJsonPath('data.course_id', $course->id)->assertJsonPath('data.position', 1)
            ->assertJsonPath('data.content', null)->assertJsonPath('data.youtube_id', null)
            ->assertJsonMissingPath('data.tasks')->assertJsonMissingPath('data.course');
        $id = $response->json('data.id');
        $response->assertHeader('Location', route('instructor.courses.lessons.show', [$course, $id]));
        $this->assertNotSame(999, $id);
        $this->getJson($url.'/'.$id)->assertOk()->assertJsonStructure([
            'data' => ['id', 'course_id', 'title', 'position', 'content', 'youtube_id', 'created_at', 'updated_at'],
        ]);
        $this->putJson($url.'/'.$id, ['title' => 'Getting Started', 'position' => 2,
            'content' => 'Welcome to Laravel.', 'youtube_id' => 'dQw4w9WgXcQ'])
            ->assertOk()->assertJsonPath('data.position', 2)->assertJsonPath('data.content', 'Welcome to Laravel.');
        $this->patchJson($url.'/'.$id, ['title' => 'Updated Introduction', 'youtube_id' => null])
            ->assertOk()->assertJsonPath('data.title', 'Updated Introduction')
            ->assertJsonPath('data.youtube_id', null)->assertJsonPath('data.content', 'Welcome to Laravel.');
        $this->patchJson($url.'/'.$id, ['position' => 2])->assertOk();
        $this->deleteJson($url.'/'.$id)->assertNoContent();
        $this->assertSoftDeleted('lessons', ['id' => $id]);
        $this->getJson($url.'/'.$id)->assertNotFound();
        $this->deleteJson($url.'/'.$id)->assertNotFound();
        $this->getJson($url)->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_nested_binding_rejects_a_lesson_from_another_course_even_for_admins(): void
    {
        $instructor = $this->instructor();
        $first = $this->course($instructor);
        $second = $this->course($instructor);
        $lesson = $this->lesson($first);
        foreach ([$instructor, User::factory()->create(['role' => 'admin'])] as $user) {
            $this->app['auth']->forgetGuards();
            $this->actingAs($user, 'web');
            $url = $this->url($second, $user->role).'/'.$lesson->id;
            foreach (['GET', 'PUT', 'PATCH', 'DELETE'] as $method) {
                $this->json($method, $url, ['title' => 'Attempt', 'position' => 2])->assertNotFound();
            }
        }
        $this->assertSame('Introduction', $lesson->fresh()->title);
    }

    public function test_instructors_cannot_manage_another_instructors_lessons(): void
    {
        $course = $this->course($this->instructor());
        $lesson = $this->lesson($course);
        $this->actingAs($this->instructor(), 'web');
        $url = $this->url($course);
        $this->getJson($url)->assertForbidden();
        $this->postJson($url, ['title' => 'Attempt', 'position' => 2])->assertForbidden();
        foreach (['GET', 'PUT', 'PATCH', 'DELETE'] as $method) {
            $this->json($method, $url.'/'.$lesson->id, ['title' => 'Attempt', 'position' => 2])->assertForbidden();
        }
        $this->assertDatabaseCount('lessons', 1);
    }

    public function test_course_status_controls_instructor_writes_but_allows_owner_reads(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $lesson = $this->lesson($course);
        $this->actingAs($instructor, 'web');
        $url = $this->url($course);
        foreach (['pending_review', 'archived'] as $status) {
            $course->update(['status' => $status]);
            $this->getJson($url)->assertOk();
            $this->getJson($url.'/'.$lesson->id)->assertOk();
            $this->postJson($url, ['title' => 'Attempt', 'position' => 2])->assertForbidden();
            $this->patchJson($url.'/'.$lesson->id, ['title' => 'Attempt'])->assertForbidden();
            $this->deleteJson($url.'/'.$lesson->id)->assertForbidden();
        }
        $course->update(['status' => 'rejected']);
        $this->patchJson($url.'/'.$lesson->id, ['title' => 'Corrected'])->assertOk();
        $this->postJson($url, ['title' => 'Another lesson', 'position' => 2])->assertCreated();
    }

    public function test_owner_can_append_and_edit_published_lessons_and_enrolled_students_can_read_them(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $course->update(['status' => 'published']);
        $existing = $this->lesson($course, 1);
        $this->lesson($course, 2)->delete();
        $this->actingAs($instructor, 'web');

        $url = $this->url($course);
        $created = $this->postJson($url, ['title' => 'New published lesson', 'content' => 'Student reading'])
            ->assertCreated()->assertJsonPath('data.position', 3);
        $id = $created->json('data.id');
        $this->patchJson($url.'/'.$existing->id, [
            'title' => 'Updated lesson', 'youtube_id' => '4RqR_OgjXc4', 'content' => 'Updated notes',
        ])->assertOk()->assertJsonPath('data.position', 1);
        $this->patchJson($url.'/'.$existing->id, ['position' => 4])->assertForbidden();
        $this->deleteJson($url.'/'.$existing->id)->assertForbidden();
        $this->assertSame('published', $course->fresh()->status);

        $student = User::factory()->create();
        $course->enrollments()->create(['student_id' => $student->id, 'status' => 'active', 'enrolled_at' => now()]);
        $this->app['auth']->forgetGuards();
        $this->actingAs($student, 'web');
        $learnerUrl = "/api/student/courses/{$course->id}/lessons";
        $this->getJson($learnerUrl)->assertOk()->assertJsonCount(2, 'data')
            ->assertJsonPath('data.1.id', $id)->assertJsonPath('data.1.position', 3);
        $this->getJson($learnerUrl.'/'.$id)->assertOk()->assertJsonPath('data.content', 'Student reading');
        $this->getJson($learnerUrl.'/'.$existing->id)->assertOk()
            ->assertJsonPath('data.title', 'Updated lesson')->assertJsonPath('data.youtube_id', '4RqR_OgjXc4')
            ->assertJsonPath('data.content', 'Updated notes');
        $this->postJson($url, ['title' => 'Student attempt'])->assertForbidden();
    }

    public function test_admin_can_manage_lessons_in_any_non_deleted_course(): void
    {
        $course = $this->course($this->instructor());
        $course->update(['status' => 'published']);
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web');
        $url = $this->url($course, 'admin');
        $response = $this->postJson($url, ['title' => 'Admin Lesson', 'position' => 1])->assertCreated();
        $id = $response->json('data.id');
        $response->assertHeader('Location', route('admin.courses.lessons.show', [$course, $id]));
        $this->getJson($url)->assertOk()->assertJsonCount(1, 'data');
        $this->getJson($url.'/'.$id)->assertOk();
        $this->patchJson($url.'/'.$id, ['content' => 'Admin update'])->assertOk();
        $this->deleteJson($url.'/'.$id)->assertNoContent();
        $this->assertSame('published', $course->fresh()->status);
    }

    public function test_positions_are_unique_per_course_including_soft_deleted_lessons(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $other = $this->course($instructor);
        $first = $this->lesson($course, 1);
        $second = $this->lesson($course, 2);
        $this->actingAs($instructor, 'web');
        $this->postJson($this->url($course), ['title' => 'Duplicate', 'position' => 1])
            ->assertUnprocessable()->assertJsonValidationErrors('position');
        $this->postJson($this->url($other), ['title' => 'Allowed in another course', 'position' => 1])->assertCreated();
        $this->patchJson($this->url($course).'/'.$second->id, ['position' => 1])
            ->assertUnprocessable()->assertJsonValidationErrors('position');
        $this->deleteJson($this->url($course).'/'.$first->id)->assertNoContent();
        $this->postJson($this->url($course), ['title' => 'Still reserved', 'position' => 1])
            ->assertUnprocessable()->assertJsonValidationErrors('position');
        $this->patchJson($this->url($course).'/'.$second->id, ['position' => 3])->assertOk();
        $this->postJson($this->url($course), ['title' => 'Freed slot', 'position' => 2])->assertCreated();
    }

    public function test_validation_bounds_protected_fields_and_put_required_fields(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $lesson = $this->lesson($course);
        $this->actingAs($instructor, 'web');
        $url = $this->url($course);
        $this->postJson($url, [])->assertUnprocessable()->assertJsonValidationErrors('title');
        foreach ([null, 0, -1, 1.5, 4294967296] as $position) {
            $this->postJson($url, ['title' => 'Invalid position', 'position' => $position])
                ->assertUnprocessable()->assertJsonValidationErrors('position');
        }
        $this->postJson($url, ['title' => str_repeat('a', 256), 'position' => 2,
            'content' => str_repeat('a', 100001), 'youtube_id' => 'https://youtube.com/example',
            'course_id' => $course->id, 'deleted_at' => now()->toISOString()])
            ->assertUnprocessable()->assertJsonValidationErrors(['title', 'content', 'youtube_id', 'course_id', 'deleted_at']);
        $this->putJson($url.'/'.$lesson->id, ['title' => 'Incomplete'])->assertUnprocessable()->assertJsonValidationErrors('position');
        $this->patchJson($url.'/'.$lesson->id, ['position' => null, 'title' => null])
            ->assertUnprocessable()->assertJsonValidationErrors(['title', 'position']);
        $this->patchJson($url.'/'.$lesson->id, ['course_id' => $course->id])
            ->assertUnprocessable()->assertJsonValidationErrors('course_id');
        $this->patchJson($url.'/'.$lesson->id, ['course_id' => null, 'id' => 999])->assertOk()
            ->assertJsonPath('data.course_id', $course->id)->assertJsonPath('data.id', $lesson->id);
    }

    public function test_index_orders_by_position_and_validates_pagination(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $this->lesson($course, 30);
        $first = $this->lesson($course, 10);
        $second = $this->lesson($course, 20);
        $this->actingAs($instructor, 'web');
        $url = $this->url($course);
        $this->getJson($url)->assertOk()->assertJsonPath('data.0.id', $first->id)->assertJsonPath('meta.per_page', 15);
        $this->getJson($url.'?per_page=1&page=2')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $second->id)->assertJsonPath('meta.total', 3);
        $this->getJson($url.'?per_page=101&page=0')->assertUnprocessable()->assertJsonValidationErrors(['page', 'per_page']);
    }

    public function test_guests_students_unapproved_instructors_and_suspended_users_are_blocked(): void
    {
        $course = $this->course($this->instructor());
        $lesson = $this->lesson($course);
        $url = $this->url($course);
        $actions = [['GET', $url], ['POST', $url], ['GET', $url.'/'.$lesson->id], ['PUT', $url.'/'.$lesson->id],
            ['PATCH', $url.'/'.$lesson->id], ['DELETE', $url.'/'.$lesson->id]];
        foreach ($actions as [$method, $path]) {
            $this->json($method, $path)->assertUnauthorized();
        }
        foreach ([User::factory()->create(), $this->instructor('pending'), $this->instructor('rejected'),
            User::factory()->create(['role' => 'instructor']), User::factory()->create(['role' => 'admin', 'status' => 'suspended'])] as $user) {
            $this->app['auth']->forgetGuards();
            $this->actingAs($user, 'web');
            foreach ($actions as [$method, $path]) {
                $this->json($method, $path, ['title' => 'Attempt', 'position' => 2])->assertForbidden();
            }
        }
    }

    public function test_instructors_cannot_use_admin_lesson_routes(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $lesson = $this->lesson($course);
        $this->actingAs($instructor, 'web');
        $url = $this->url($course, 'admin');
        $this->getJson($url)->assertForbidden();
        $this->postJson($url, ['title' => 'Attempt', 'position' => 2])->assertForbidden();
        foreach (['GET', 'PUT', 'PATCH', 'DELETE'] as $method) {
            $this->json($method, $url.'/'.$lesson->id, ['title' => 'Attempt', 'position' => 2])->assertForbidden();
        }
    }

    public function test_deleted_and_missing_parents_or_lessons_cannot_be_accessed(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $lesson = $this->lesson($course);
        $course->delete();
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web');
        $url = $this->url($course, 'admin');
        $this->getJson($url)->assertNotFound();
        $this->postJson($url, ['title' => 'Attempt', 'position' => 2])->assertNotFound();
        foreach (['GET', 'PUT', 'PATCH', 'DELETE'] as $method) {
            $this->json($method, $url.'/'.$lesson->id, ['title' => 'Attempt', 'position' => 2])->assertNotFound();
        }
        $course->restore();
        $this->getJson($url.'/99999')->assertNotFound();
        $this->getJson('/api/admin/courses/99999/lessons')->assertNotFound();
    }

    public function test_deletion_preserves_tasks_resources_submissions_and_progress(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $lesson = $this->lesson($course);
        $resource = $lesson->resources()->create(['title' => 'Notes', 'file_url' => 'resources/notes.pdf']);
        $task = $lesson->tasks()->create(['title' => 'Assignment', 'type' => 'assignment']);
        $student = User::factory()->create();
        $submission = $task->submissions()->create(['student_id' => $student->id]);
        $enrollment = $course->enrollments()->create(['student_id' => $student->id]);
        $progress = $enrollment->lessonProgress()->create(['lesson_id' => $lesson->id, 'completed_at' => now()]);
        $this->actingAs($instructor, 'web')->deleteJson($this->url($course).'/'.$lesson->id)->assertNoContent();
        $this->assertTrue($resource->fresh()->lesson->trashed());
        $this->assertTrue($task->fresh()->lesson->trashed());
        $this->assertTrue($progress->fresh()->lesson->trashed());
        $this->assertNotNull($submission->fresh());
        $this->assertNotNull($progress->fresh()->completed_at);
    }

    public function test_stateful_lesson_writes_require_csrf(): void
    {
        $this->app['env'] = 'local';
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $this->actingAs($instructor, 'web')->withHeader('Origin', 'http://localhost:5173');
        $body = ['title' => 'Introduction', 'position' => 1];
        $this->withSession(['_token' => 'known-csrf'])->postJson($this->url($course), $body)->assertStatus(419);
        $this->withSession(['_token' => 'known-csrf'])->withHeader('X-CSRF-TOKEN', 'known-csrf')
            ->postJson($this->url($course), $body)->assertCreated();
    }

    private function instructor(string $approval = 'approved'): User
    {
        $user = User::factory()->create(['role' => 'instructor']);
        $user->instructorProfile()->create(['approval_status' => $approval]);

        return $user;
    }

    private function course(User $instructor): Course
    {
        $category = Category::firstOrCreate(['slug' => 'development'], ['name' => 'Development']);

        return $instructor->courses()->create(['category_id' => $category->id,
            'title' => 'Laravel Basics', 'slug' => 'course-'.Course::withTrashed()->count(), 'description' => 'Learn Laravel.'])->refresh();
    }

    private function lesson(Course $course, int $position = 1): Lesson
    {
        return $course->lessons()->create(['title' => 'Introduction', 'position' => $position]);
    }

    private function url(Course $course, string $role = 'instructor'): string
    {
        return '/api/'.$role.'/courses/'.$course->id.'/lessons';
    }
}
