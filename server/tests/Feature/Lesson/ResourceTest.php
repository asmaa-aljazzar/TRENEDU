<?php

namespace Tests\Feature\Lesson;

use App\Models\Category;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\Resource;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ResourceTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_create_show_replace_patch_and_delete_a_resource(): void
    {
        $instructor = $this->instructor();
        $lesson = $this->lesson($instructor);
        $this->actingAs($instructor, 'web');
        $url = $this->url($lesson);
        $response = $this->postJson($url, [...$this->body(), 'id' => 999])->assertCreated()
            ->assertJsonPath('data.lesson_id', $lesson->id)->assertJsonPath('data.title', 'Lesson Notes')
            ->assertJsonMissingPath('data.lesson')->assertJsonMissingPath('data.course');
        $id = $response->json('data.id');
        $this->assertNotSame(999, $id);
        $response->assertHeader('Location', route('instructor.courses.lessons.resources.show', [$lesson->course, $lesson, $id]));
        $this->getJson($url.'/'.$id)->assertOk()->assertJsonStructure([
            'data' => ['id', 'lesson_id', 'title', 'file_url', 'created_at', 'updated_at'],
        ]);
        $this->putJson($url.'/'.$id, ['title' => 'Updated Notes', 'file_url' => 'https://example.com/updated.pdf'])
            ->assertOk()->assertJsonPath('data.file_url', 'https://example.com/updated.pdf');
        $this->patchJson($url.'/'.$id, ['title' => 'Renamed Notes'])->assertOk()
            ->assertJsonPath('data.title', 'Renamed Notes')->assertJsonPath('data.file_url', 'https://example.com/updated.pdf');
        $this->deleteJson($url.'/'.$id)->assertNoContent();
        $this->assertDatabaseMissing('resources', ['id' => $id]);
        $this->assertDatabaseHas('lessons', ['id' => $lesson->id, 'deleted_at' => null]);
        $this->getJson($url.'/'.$id)->assertNotFound();
        $this->deleteJson($url.'/'.$id)->assertNotFound();
        $this->getJson($url)->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_binding_rejects_wrong_course_and_wrong_lesson_even_for_admins(): void
    {
        $instructor = $this->instructor();
        $first = $this->lesson($instructor);
        $second = $first->course->lessons()->create(['title' => 'Second Lesson', 'position' => 2]);
        $otherCourseLesson = $this->lesson($instructor);
        $resource = $this->resource($first);

        foreach ([$instructor, User::factory()->create(['role' => 'admin'])] as $user) {
            $this->app['auth']->forgetGuards();
            $this->actingAs($user, 'web');
            $wrongLesson = $this->url($second, $user->role).'/'.$resource->id;
            $wrongCourse = '/api/'.$user->role.'/courses/'.$otherCourseLesson->course_id.'/lessons/'.$first->id.'/resources';
            $this->getJson($wrongCourse)->assertNotFound();
            $this->postJson($wrongCourse, $this->body())->assertNotFound();
            foreach (['GET', 'PUT', 'PATCH', 'DELETE'] as $method) {
                $this->json($method, $wrongLesson, $this->body())->assertNotFound();
                $this->json($method, $wrongCourse.'/'.$resource->id, $this->body())->assertNotFound();
            }
        }
        $this->assertSame('Lesson Notes', $resource->fresh()->title);
    }

    public function test_instructors_cannot_manage_resources_in_another_instructors_course(): void
    {
        $lesson = $this->lesson($this->instructor());
        $resource = $this->resource($lesson);
        $this->actingAs($this->instructor(), 'web');
        foreach ($this->actions($lesson, $resource) as [$method, $url]) {
            $this->json($method, $url, $this->body())->assertForbidden();
        }
        $this->assertDatabaseCount('resources', 1);
    }

    public function test_instructor_writes_follow_course_state_but_owner_reads_remain_available(): void
    {
        $instructor = $this->instructor();
        $lesson = $this->lesson($instructor);
        $resource = $this->resource($lesson);
        $course = $lesson->course;
        $url = $this->url($lesson);
        $this->actingAs($instructor, 'web');

        foreach (['pending_review', 'published', 'archived'] as $status) {
            $course->update(['status' => $status]);
            $this->getJson($url)->assertOk();
            $this->getJson($url.'/'.$resource->id)->assertOk();
            $this->postJson($url, $this->body())->assertForbidden();
            foreach (['PUT', 'PATCH', 'DELETE'] as $method) {
                $this->json($method, $url.'/'.$resource->id, $this->body())->assertForbidden();
            }
        }
        $course->update(['status' => 'rejected']);
        $this->patchJson($url.'/'.$resource->id, ['title' => 'Corrected'])->assertOk();
        $this->postJson($url, $this->body())->assertCreated();
    }

    public function test_admin_can_manage_resources_in_a_published_course(): void
    {
        $lesson = $this->lesson($this->instructor());
        $lesson->course->update(['status' => 'published']);
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web');
        $url = $this->url($lesson, 'admin');
        $response = $this->postJson($url, $this->body())->assertCreated();
        $id = $response->json('data.id');
        $response->assertHeader('Location', route('admin.courses.lessons.resources.show', [$lesson->course, $lesson, $id]));
        $this->getJson($url)->assertOk()->assertJsonCount(1, 'data');
        $this->getJson($url.'/'.$id)->assertOk();
        $this->patchJson($url.'/'.$id, ['title' => 'Admin Update'])->assertOk();
        $this->deleteJson($url.'/'.$id)->assertNoContent();
        $this->assertSame('published', $lesson->course->fresh()->status);
    }

    public function test_title_and_http_links_are_validated_for_create_and_full_or_partial_updates(): void
    {
        $instructor = $this->instructor();
        $lesson = $this->lesson($instructor);
        $this->actingAs($instructor, 'web');
        $url = $this->url($lesson);
        $this->postJson($url, [])->assertUnprocessable()->assertJsonValidationErrors(['title', 'file_url']);
        foreach (['notes.pdf', '/storage/notes.pdf', 'ftp://example.com/notes.pdf', 'javascript:alert(1)',
            'file:///private/notes.pdf', 'data:text/plain,hello', 'not-a-url'] as $fileUrl) {
            $this->postJson($url, ['title' => 'Invalid Link', 'file_url' => $fileUrl])
                ->assertUnprocessable()->assertJsonValidationErrors('file_url');
        }
        $this->postJson($url, ['title' => str_repeat('a', 256), 'file_url' => 'https://example.com/'.str_repeat('a', 2048)])
            ->assertUnprocessable()->assertJsonValidationErrors(['title', 'file_url']);
        $response = $this->postJson($url, ['title' => 'Public Link', 'file_url' => 'http://example.com/notes.pdf?version=1'])
            ->assertCreated()->assertJsonPath('data.file_url', 'http://example.com/notes.pdf?version=1');
        $id = $response->json('data.id');
        $this->putJson($url.'/'.$id, ['title' => 'Incomplete'])->assertUnprocessable()->assertJsonValidationErrors('file_url');
        $this->patchJson($url.'/'.$id, ['title' => null, 'file_url' => null])
            ->assertUnprocessable()->assertJsonValidationErrors(['title', 'file_url']);
    }

    public function test_parent_ids_and_timestamps_cannot_be_overwritten(): void
    {
        $instructor = $this->instructor();
        $lesson = $this->lesson($instructor);
        $resource = $this->resource($lesson);
        $this->actingAs($instructor, 'web');
        $url = $this->url($lesson);
        $this->postJson($url, [...$this->body(), 'lesson_id' => $lesson->id, 'course_id' => $lesson->course_id,
            'created_at' => now()->toISOString(), 'updated_at' => now()->toISOString()])->assertUnprocessable()
            ->assertJsonValidationErrors(['lesson_id', 'course_id', 'created_at', 'updated_at']);
        $this->patchJson($url.'/'.$resource->id, ['lesson_id' => 999])->assertUnprocessable()->assertJsonValidationErrors('lesson_id');
        $this->patchJson($url.'/'.$resource->id, ['lesson_id' => null, 'course_id' => null, 'id' => 999])
            ->assertOk()->assertJsonPath('data.id', $resource->id)->assertJsonPath('data.lesson_id', $lesson->id);
    }

    public function test_index_is_paginated_scoped_and_stably_ordered(): void
    {
        $instructor = $this->instructor();
        $lesson = $this->lesson($instructor);
        $first = $this->resource($lesson);
        $second = $this->resource($lesson);
        $this->resource($this->lesson($instructor));
        $this->actingAs($instructor, 'web');
        $url = $this->url($lesson);
        $this->getJson($url)->assertOk()->assertJsonCount(2, 'data')->assertJsonPath('data.0.id', $first->id)
            ->assertJsonPath('meta.total', 2)->assertJsonPath('meta.per_page', 15);
        $this->getJson($url.'?per_page=1&page=2')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $second->id);
        $this->getJson($url.'?per_page=101&page=0')->assertUnprocessable()->assertJsonValidationErrors(['page', 'per_page']);
    }

    public function test_guests_students_unapproved_and_suspended_accounts_are_blocked(): void
    {
        $lesson = $this->lesson($this->instructor());
        $resource = $this->resource($lesson);
        foreach ($this->actions($lesson, $resource) as [$method, $url]) {
            $this->json($method, $url, $this->body())->assertUnauthorized();
        }
        foreach ([User::factory()->create(), $this->instructor('pending'), $this->instructor('rejected'),
            User::factory()->create(['role' => 'instructor']),
            User::factory()->create(['role' => 'instructor', 'status' => 'suspended'])] as $user) {
            $this->app['auth']->forgetGuards();
            $this->actingAs($user, 'web');
            foreach ($this->actions($lesson, $resource) as [$method, $url]) {
                $this->json($method, $url, $this->body())->assertForbidden();
            }
        }
        $this->app['auth']->forgetGuards();
        $this->actingAs(User::factory()->create(['role' => 'admin', 'status' => 'suspended']), 'web');
        foreach ($this->actions($lesson, $resource, 'admin') as [$method, $url]) {
            $this->json($method, $url, $this->body())->assertForbidden();
        }
    }

    public function test_instructors_cannot_use_admin_resource_routes(): void
    {
        $instructor = $this->instructor();
        $lesson = $this->lesson($instructor);
        $resource = $this->resource($lesson);
        $this->actingAs($instructor, 'web');
        foreach ($this->actions($lesson, $resource, 'admin') as [$method, $url]) {
            $this->json($method, $url, $this->body())->assertForbidden();
        }
    }

    public function test_deleted_parents_hide_resources_without_deleting_them(): void
    {
        $lesson = $this->lesson($this->instructor());
        $resource = $this->resource($lesson);
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web');
        $course = $lesson->course;
        foreach ([$lesson, $course] as $parent) {
            $parent->delete();
            foreach ($this->actions($lesson, $resource, 'admin') as [$method, $url]) {
                $this->json($method, $url, $this->body())->assertNotFound();
            }
            $this->assertDatabaseHas('resources', ['id' => $resource->id]);
            $parent->restore();
        }
        $this->getJson($this->url($lesson, 'admin').'/99999')->assertNotFound();
        $this->getJson('/api/admin/courses/99999/lessons/'.$lesson->id.'/resources')->assertNotFound();
        $this->getJson('/api/admin/courses/'.$course->id.'/lessons/99999/resources')->assertNotFound();
    }

    public function test_deleting_one_resource_preserves_other_lesson_records(): void
    {
        $instructor = $this->instructor();
        $lesson = $this->lesson($instructor);
        $resource = $this->resource($lesson);
        $other = $this->resource($lesson);
        $task = $lesson->tasks()->create(['title' => 'Assignment', 'type' => 'assignment']);
        $student = User::factory()->create();
        $enrollment = $lesson->course->enrollments()->create(['student_id' => $student->id]);
        $progress = $enrollment->lessonProgress()->create(['lesson_id' => $lesson->id]);
        $this->actingAs($instructor, 'web')->deleteJson($this->url($lesson).'/'.$resource->id)->assertNoContent();
        $this->assertDatabaseMissing('resources', ['id' => $resource->id]);
        $this->assertNotNull($other->fresh());
        $this->assertNotNull($task->fresh());
        $this->assertNotNull($progress->fresh());
        $this->assertFalse($lesson->fresh()->trashed());
    }

    public function test_stateful_resource_writes_require_csrf(): void
    {
        $this->app['env'] = 'local';
        $instructor = $this->instructor();
        $lesson = $this->lesson($instructor);
        $this->actingAs($instructor, 'web')->withHeader('Origin', 'http://localhost:5173');
        $this->withSession(['_token' => 'known-csrf'])->postJson($this->url($lesson), $this->body())->assertStatus(419);
        $this->withSession(['_token' => 'known-csrf'])->withHeader('X-CSRF-TOKEN', 'known-csrf')
            ->postJson($this->url($lesson), $this->body())->assertCreated();
    }

    private function instructor(string $approval = 'approved'): User
    {
        $user = User::factory()->create(['role' => 'instructor']);
        $user->instructorProfile()->create(['approval_status' => $approval]);

        return $user;
    }

    private function lesson(User $instructor): Lesson
    {
        $category = Category::firstOrCreate(['slug' => 'development'], ['name' => 'Development']);
        $course = $instructor->courses()->create(['category_id' => $category->id, 'title' => 'Laravel Basics',
            'slug' => 'course-'.Course::withTrashed()->count(), 'description' => 'Learn Laravel.']);

        return $course->lessons()->create(['title' => 'Introduction', 'position' => 1]);
    }

    private function resource(Lesson $lesson): Resource
    {
        return $lesson->resources()->create($this->body());
    }

    private function body(): array
    {
        return ['title' => 'Lesson Notes', 'file_url' => 'https://example.com/notes.pdf'];
    }

    private function url(Lesson $lesson, string $role = 'instructor'): string
    {
        return '/api/'.$role.'/courses/'.$lesson->course_id.'/lessons/'.$lesson->id.'/resources';
    }

    private function actions(Lesson $lesson, Resource $resource, string $role = 'instructor'): array
    {
        $url = $this->url($lesson, $role);

        return [['GET', $url], ['POST', $url], ['GET', $url.'/'.$resource->id], ['PUT', $url.'/'.$resource->id],
            ['PATCH', $url.'/'.$resource->id], ['DELETE', $url.'/'.$resource->id]];
    }
}
