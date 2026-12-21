<?php

namespace Tests\Feature\Course;

use App\Models\Category;
use App\Models\Course;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CourseTest extends TestCase
{
    use RefreshDatabase;

    public function test_approved_instructor_can_create_show_edit_and_soft_delete_a_draft(): void
    {
        $instructor = $this->instructor();
        $this->actingAs($instructor, 'web');
        Storage::fake('public');
        $this->postJson('/api/instructor/courses', $this->body())->assertUnprocessable()->assertJsonValidationErrors('cover_image');
        $this->postJson('/api/instructor/courses', [...$this->body(), 'cover_image' => UploadedFile::fake()->create('invalid.txt')])
            ->assertUnprocessable()->assertJsonValidationErrors('cover_image');
        $response = $this->postJson('/api/instructor/courses', [...$this->body(), 'cover_image' => $this->cover()])->assertCreated()
            ->assertJsonPath('data.status', 'draft')->assertJsonPath('data.price', '0.00')
            ->assertJsonPath('data.instructor_id', $instructor->id)->assertJsonPath('data.language', 'en')
            ->assertJsonMissingPath('data.ai_review_note')->assertJsonMissingPath('data.instructor.email');
        $id = $response->json('data.id');
        $path = Course::findOrFail($id)->cover_image;
        Storage::disk('public')->assertExists(substr($path, strlen('storage/')));
        $response->assertJsonPath('data.cover_url', asset($path));
        $response->assertHeader('Location', route('instructor.courses.show', $id));
        $this->getJson('/api/instructor/courses/'.$id)->assertOk()->assertJsonPath('data.category.slug', 'development');
        $this->patchJson('/api/instructor/courses/'.$id, ['title' => 'Updated', 'price' => '19.95'])
            ->assertOk()->assertJsonPath('data.title', 'Updated')->assertJsonPath('data.price', '19.95');
        $this->deleteJson('/api/instructor/courses/'.$id)->assertNoContent();
        $this->assertSoftDeleted('courses', ['id' => $id, 'status' => 'archived']);
        $this->getJson('/api/instructor/courses/'.$id)->assertNotFound();
        $this->getJson('/api/instructor/courses')->assertJsonCount(0, 'data');
    }

    public function test_instructors_cannot_read_change_or_delete_someone_elses_courses(): void
    {
        $course = $this->course($this->instructor());
        $this->actingAs($this->instructor(), 'web');
        $this->getJson('/api/instructor/courses')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson('/api/instructor/courses/'.$course->id)->assertForbidden();
        $this->patchJson('/api/instructor/courses/'.$course->id, ['title' => 'Attempt'])->assertForbidden();
        $this->deleteJson('/api/instructor/courses/'.$course->id)->assertForbidden();
        $this->assertSame('Laravel Basics', $course->fresh()->title);
    }

    public function test_instructors_submit_for_review_and_cannot_modify_locked_states(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $this->actingAs($instructor, 'web');
        $this->patchJson('/api/instructor/courses/'.$course->id, ['status' => 'pending_review'])->assertOk();
        foreach (['pending_review', 'archived'] as $status) {
            $course->update(['status' => $status]);
            $this->getJson('/api/instructor/courses/'.$course->id)->assertOk();
            $this->patchJson('/api/instructor/courses/'.$course->id, ['title' => 'Attempt'])->assertForbidden();
            $this->deleteJson('/api/instructor/courses/'.$course->id)->assertForbidden();
        }
        $course->update(['status' => 'rejected']);
        $this->patchJson('/api/instructor/courses/'.$course->id, ['title' => 'Corrected', 'status' => 'draft'])
            ->assertOk()->assertJsonPath('data.status', 'draft');
        $this->patchJson('/api/instructor/courses/'.$course->id, ['status' => 'published'])
            ->assertUnprocessable()->assertJsonValidationErrors('status');
    }

    public function test_instructor_can_edit_published_details_and_replace_the_cover(): void
    {
        Storage::fake('public');
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $course->update(['status' => 'published']);
        $url = '/api/instructor/courses/'.$course->id;
        $this->actingAs($instructor, 'web')->patchJson($url, ['price' => '19.95'])->assertForbidden();
        $this->patchJson($url, ['slug' => 'new-slug'])->assertForbidden();
        $this->patchJson($url, ['status' => 'draft'])->assertForbidden();
        $this->deleteJson($url)->assertForbidden();
        $this->post($url, ['_method' => 'PATCH', 'title' => 'Updated title', 'cover_image' => $this->cover()])
            ->assertOk()->assertJsonPath('data.status', 'published');
        $oldPath = substr($course->fresh()->cover_image, strlen('storage/'));
        Storage::disk('public')->assertExists($oldPath);
        $this->post($url, ['_method' => 'PATCH', 'cover_image' => $this->cover()])->assertOk();
        Storage::disk('public')->assertMissing($oldPath);
        $this->getJson('/api/courses/'.$course->slug)->assertOk()->assertJsonPath('data.title', 'Updated title')
            ->assertJsonPath('data.cover_url', asset($course->fresh()->cover_image));
    }

    public function test_admin_can_create_for_an_approved_instructor_and_manage_all_courses(): void
    {
        $instructor = $this->instructor();
        $other = $this->course($instructor);
        $admin = User::factory()->create(['role' => 'admin']);
        $this->actingAs($admin, 'web');
        $response = $this->postJson('/api/admin/courses', [
            ...$this->body('second-course'), 'instructor_id' => $instructor->id,
        ])->assertCreated()->assertJsonPath('data.status', 'draft');
        $response->assertHeader('Location', route('admin.courses.show', $response->json('data.id')));
        $this->getJson('/api/admin/courses')->assertOk()->assertJsonCount(2, 'data');
        $this->getJson('/api/admin/courses/'.$other->id)->assertOk()->assertJsonPath('data.ai_review_note', null);
        $published = $this->patchJson('/api/admin/courses/'.$other->id, ['status' => 'published'])->assertOk();
        $firstPublished = $published->json('data.published_at');
        $this->assertNotNull($firstPublished);
        $this->travel(1)->hours();
        $this->patchJson('/api/admin/courses/'.$other->id, ['title' => 'Admin Edit'])->assertOk()
            ->assertJsonPath('data.published_at', $firstPublished);
        $this->deleteJson('/api/admin/courses/'.$other->id)->assertNoContent();
        $this->assertSoftDeleted($other);
    }

    public function test_only_active_approved_instructors_are_valid_admin_course_owners(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web');
        $this->postJson('/api/admin/courses', $this->body())->assertUnprocessable()->assertJsonValidationErrors('instructor_id');
        $pending = $this->instructor('pending');
        $suspended = $this->instructor();
        $suspended->update(['name' => 'Suspended']);
        $suspended->status = 'suspended';
        $suspended->save();
        $deleted = $this->instructor();
        $deleted->delete();
        foreach ([$pending, $suspended, $deleted, User::factory()->create()] as $owner) {
            $this->postJson('/api/admin/courses', [...$this->body(), 'instructor_id' => $owner->id])
                ->assertUnprocessable()->assertJsonValidationErrors('instructor_id');
        }
        $this->assertDatabaseCount('courses', 0);
    }

    public function test_admin_cannot_publish_a_course_whose_instructor_is_no_longer_eligible(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web');
        $instructor->instructorProfile->update(['approval_status' => 'rejected']);
        $this->patchJson('/api/admin/courses/'.$course->id, ['status' => 'published'])
            ->assertUnprocessable()->assertJsonValidationErrors('status');
        $this->assertSame('draft', $course->fresh()->status);
    }

    public function test_guests_students_unapproved_and_suspended_instructors_cannot_manage_courses(): void
    {
        $course = $this->course($this->instructor());
        $actions = [['GET', '/api/instructor/courses'], ['POST', '/api/instructor/courses'],
            ['GET', '/api/instructor/courses/'.$course->id], ['PUT', '/api/instructor/courses/'.$course->id],
            ['PATCH', '/api/instructor/courses/'.$course->id], ['DELETE', '/api/instructor/courses/'.$course->id]];
        foreach ($actions as [$method, $url]) {
            $this->json($method, $url)->assertUnauthorized();
        }
        $suspended = $this->instructor();
        $suspended->status = 'suspended';
        $suspended->save();
        foreach ([User::factory()->create(), $this->instructor('pending'), $this->instructor('rejected'),
            User::factory()->create(['role' => 'instructor']), $suspended] as $user) {
            $this->app['auth']->forgetGuards();
            $this->actingAs($user, 'web');
            foreach ($actions as [$method, $url]) {
                $this->json($method, $url, $this->body())->assertForbidden();
            }
        }
    }

    public function test_instructors_cannot_use_admin_routes_and_admins_use_the_admin_prefix(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $this->actingAs($instructor, 'web');
        foreach (['GET', 'POST'] as $method) {
            $this->json($method, '/api/admin/courses', $this->body())->assertForbidden();
        }
        foreach (['GET', 'PUT', 'PATCH', 'DELETE'] as $method) {
            $this->json($method, '/api/admin/courses/'.$course->id, $this->body())->assertForbidden();
        }
        $this->app['auth']->forgetGuards();
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web')->getJson('/api/instructor/courses')->assertForbidden();
    }

    public function test_validation_rejects_invalid_content_and_protects_workflow_and_owner_fields(): void
    {
        $instructor = $this->instructor();
        $this->actingAs($instructor, 'web');
        $this->postJson('/api/instructor/courses', [])->assertUnprocessable()
            ->assertJsonValidationErrors(['category_id', 'title', 'slug', 'description']);
        $this->postJson('/api/instructor/courses', [
            ...$this->body(), 'category_id' => 99999, 'slug' => 'Bad Slug', 'language' => 'invalid-language',
            'level' => 'expert', 'price' => '-1', 'currency' => 'XYZ', 'intro_youtube_id' => 'https://youtube.com/example',
            'instructor_id' => $instructor->id, 'status' => 'published', 'published_at' => now()->toISOString(),
            'ai_review_note' => 'approved',
        ])->assertUnprocessable()->assertJsonValidationErrors(['category_id', 'slug', 'language', 'level',
            'price', 'currency', 'intro_youtube_id', 'instructor_id', 'status', 'published_at', 'ai_review_note']);
        $course = $this->course($instructor);
        $this->patchJson('/api/instructor/courses/'.$course->id, ['price' => '1.234'])
            ->assertUnprocessable()->assertJsonValidationErrors('price');
        $this->patchJson('/api/instructor/courses/'.$course->id, ['price' => '10000000000'])
            ->assertUnprocessable()->assertJsonValidationErrors('price');
        $this->patchJson('/api/instructor/courses/'.$course->id, ['instructor_id' => $instructor->id])
            ->assertUnprocessable()->assertJsonValidationErrors('instructor_id');
        $this->putJson('/api/instructor/courses/'.$course->id, ['title' => 'Incomplete'])
            ->assertUnprocessable()->assertJsonValidationErrors(['category_id', 'slug', 'description', 'language', 'level', 'price', 'currency']);
    }

    public function test_put_partial_update_unique_slug_and_archived_slug_reservation(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $this->actingAs($instructor, 'web');
        $body = [...$this->body(), 'language' => 'ar', 'level' => 'all_levels', 'price' => '20.00', 'currency' => 'USD',
            'intro_youtube_id' => 'dQw4w9WgXcQ'];
        $this->putJson('/api/instructor/courses/'.$course->id, $body)->assertOk()->assertJsonPath('data.price', '20.00');
        $this->patchJson('/api/instructor/courses/'.$course->id, ['intro_youtube_id' => null])->assertOk()
            ->assertJsonPath('data.intro_youtube_id', null)->assertJsonPath('data.language', 'ar');
        $this->postJson('/api/instructor/courses', $this->body())->assertUnprocessable()->assertJsonValidationErrors('slug');
        $course->delete();
        $this->postJson('/api/instructor/courses', $this->body())->assertUnprocessable()->assertJsonValidationErrors('slug');
    }

    public function test_lists_are_scoped_paginated_and_filtered_without_leaking_other_instructors(): void
    {
        $instructor = $this->instructor();
        $draft = $this->course($instructor);
        $published = $this->course($instructor, 'published');
        $published->update(['status' => 'published']);
        $this->course($this->instructor(), 'someone-elses-course');
        $this->actingAs($instructor, 'web');
        $this->getJson('/api/instructor/courses?per_page=1&page=1')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $draft->id)->assertJsonPath('meta.total', 2);
        $this->getJson('/api/instructor/courses?status=published&category_id='.$published->category_id)
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $published->id);
        $this->getJson('/api/instructor/courses?per_page=101&page=0&status=invalid')->assertUnprocessable()
            ->assertJsonValidationErrors(['per_page', 'page', 'status']);
    }

    public function test_soft_deletion_preserves_enrollments_orders_and_lesson_history(): void
    {
        $instructor = $this->instructor();
        $course = $this->course($instructor);
        $student = User::factory()->create();
        $order = $course->orders()->create(['student_id' => $student->id, 'amount' => 10,
            'platform_fee' => 2, 'instructor_earning' => 8, 'status' => 'completed']);
        $enrollment = $course->enrollments()->create(['student_id' => $student->id, 'order_id' => $order->id]);
        $lesson = $course->lessons()->create(['title' => 'Lesson', 'position' => 1]);
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web')
            ->deleteJson('/api/admin/courses/'.$course->id)->assertNoContent();
        $this->assertTrue($order->fresh()->course->trashed());
        $this->assertTrue($enrollment->fresh()->course->trashed());
        $this->assertNotNull($lesson->fresh());
    }

    public function test_missing_courses_return_not_found(): void
    {
        $this->actingAs($this->instructor(), 'web');
        foreach (['GET', 'PUT', 'PATCH', 'DELETE'] as $method) {
            $this->json($method, '/api/instructor/courses/99999', [])->assertNotFound();
        }
    }

    public function test_stateful_course_writes_require_csrf(): void
    {
        $this->app['env'] = 'local';
        $this->actingAs($this->instructor(), 'web')->withHeader('Origin', 'http://localhost:5173');
        Storage::fake('public');
        $body = [...$this->body(), 'cover_image' => $this->cover()];
        $this->withSession(['_token' => 'known-csrf'])->postJson('/api/instructor/courses', $body)->assertStatus(419);
        $this->withSession(['_token' => 'known-csrf'])->withHeader('X-CSRF-TOKEN', 'known-csrf')
            ->postJson('/api/instructor/courses', $body)->assertCreated();
    }

    private function cover(): UploadedFile
    {
        return UploadedFile::fake()->createWithContent('cover.jpg', file_get_contents(public_path('catalog/courses/photography.jpg')));
    }

    public function test_published_course_displays_the_uploaded_cover(): void
    {
        Storage::fake('public');
        $this->actingAs($this->instructor(), 'web')->postJson('/api/instructor/courses', [
            ...$this->body(), 'cover_image' => $this->cover(),
        ])->assertCreated();
        $course = Course::sole();
        $course->update(['status' => 'published', 'published_at' => now()]);
        $this->getJson('/api/courses/'.$course->slug)->assertOk()->assertJsonPath('data.cover_url', asset($course->cover_image));
    }

    private function instructor(string $approval = 'approved'): User
    {
        $user = User::factory()->create(['role' => 'instructor']);
        $user->instructorProfile()->create(['approval_status' => $approval]);

        return $user;
    }

    private function body(string $slug = 'laravel-basics'): array
    {
        $category = Category::firstOrCreate(['slug' => 'development'], ['name' => 'Development']);

        return ['category_id' => $category->id, 'title' => 'Laravel Basics', 'slug' => $slug, 'description' => 'Learn Laravel.'];
    }

    private function course(User $instructor, string $slug = 'laravel-basics'): Course
    {
        return Course::create([...$this->body($slug), 'instructor_id' => $instructor->id])->refresh();
    }
}
