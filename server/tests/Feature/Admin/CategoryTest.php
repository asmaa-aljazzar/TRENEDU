<?php

namespace Tests\Feature\Admin;

use App\Models\Category;
use App\Models\Course;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CategoryTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_create_show_update_and_delete_a_category(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web');
        $response = $this->postJson('/api/admin/categories', [
            'name' => 'Web Development', 'slug' => 'web-development', 'id' => 999,
        ])->assertCreated()->assertJsonPath('data.name', 'Web Development');
        $id = $response->json('data.id');
        $response->assertHeader('Location', route('admin.categories.show', $id));
        $this->assertNotSame(999, $id);
        $this->getJson('/api/admin/categories/'.$id)->assertOk()->assertJsonStructure([
            'data' => ['id', 'name', 'slug', 'created_at', 'updated_at'],
        ]);
        $this->putJson('/api/admin/categories/'.$id, [
            'name' => 'Backend', 'slug' => 'backend',
        ])->assertOk()->assertJsonPath('data.slug', 'backend');
        $this->patchJson('/api/admin/categories/'.$id, ['name' => 'Backend Development'])
            ->assertOk()->assertJsonPath('data.slug', 'backend')->assertJsonPath('data.name', 'Backend Development');
        $this->patchJson('/api/admin/categories/'.$id, ['slug' => 'backend'])->assertOk();
        $this->deleteJson('/api/admin/categories/'.$id)->assertNoContent();
        $this->assertDatabaseMissing('categories', ['id' => $id]);
        $this->getJson('/api/admin/categories/'.$id)->assertNotFound();
    }

    public function test_index_is_paginated_with_validated_page_sizes_and_stable_order(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web');
        foreach (range(1, 16) as $number) {
            Category::create(['name' => 'Category '.$number, 'slug' => 'category-'.$number]);
        }
        $this->getJson('/api/admin/categories')->assertOk()->assertJsonCount(15, 'data')
            ->assertJsonPath('meta.total', 16)->assertJsonPath('meta.per_page', 15)->assertJsonPath('data.0.slug', 'category-1');
        $this->getJson('/api/admin/categories?per_page=2&page=2')->assertOk()->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.slug', 'category-3')->assertJsonPath('meta.current_page', 2)
            ->assertJsonStructure(['data', 'links', 'meta']);
        $this->getJson('/api/admin/categories?per_page=101&page=0')->assertUnprocessable()
            ->assertJsonValidationErrors(['per_page', 'page']);
    }

    public function test_invalid_and_duplicate_slugs_are_rejected_and_put_requires_both_fields(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web');
        $first = Category::create(['name' => 'Development', 'slug' => 'development']);
        $second = Category::create(['name' => 'Design', 'slug' => 'design']);
        $this->postJson('/api/admin/categories', [])->assertUnprocessable()->assertJsonValidationErrors(['name', 'slug']);
        foreach (['Development', 'web development', '-development', 'development-', 'web--development', 'development'] as $slug) {
            $this->postJson('/api/admin/categories', ['name' => 'Example', 'slug' => $slug])
                ->assertUnprocessable()->assertJsonValidationErrors('slug');
        }
        $this->postJson('/api/admin/categories', ['name' => str_repeat('a', 256), 'slug' => str_repeat('a', 256)])
            ->assertUnprocessable()->assertJsonValidationErrors(['name', 'slug']);
        $this->putJson('/api/admin/categories/'.$first->id, ['name' => 'Renamed'])
            ->assertUnprocessable()->assertJsonValidationErrors('slug');
        $this->patchJson('/api/admin/categories/'.$first->id, ['slug' => $second->slug])
            ->assertUnprocessable()->assertJsonValidationErrors('slug');
        $this->patchJson('/api/admin/categories/'.$first->id, ['name' => null, 'slug' => null])
            ->assertUnprocessable()->assertJsonValidationErrors(['name', 'slug']);
        $this->assertDatabaseHas('categories', ['id' => $first->id, 'name' => 'Development', 'slug' => 'development']);
    }

    public function test_deleting_a_category_with_active_or_archived_courses_returns_conflict(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web');
        $instructor = User::factory()->create(['role' => 'instructor']);
        $category = Category::create(['name' => 'Development', 'slug' => 'development']);
        $course = Course::create([
            'instructor_id' => $instructor->id, 'category_id' => $category->id,
            'title' => 'Laravel', 'slug' => 'laravel', 'description' => 'Introduction',
        ]);
        $this->deleteJson('/api/admin/categories/'.$category->id)->assertConflict();
        $course->delete();
        $this->deleteJson('/api/admin/categories/'.$category->id)->assertConflict()->assertJsonPath(
            'message',
            'Cannot delete a category that has courses. Reassign its courses first.'
        );
        $this->assertDatabaseHas('categories', ['id' => $category->id]);
        $this->assertSoftDeleted($course);
    }

    public function test_all_category_actions_require_an_active_admin(): void
    {
        $category = Category::create(['name' => 'Development', 'slug' => 'development']);
        $actions = [
            ['GET', '/api/admin/categories'], ['POST', '/api/admin/categories'],
            ['GET', '/api/admin/categories/'.$category->id], ['PUT', '/api/admin/categories/'.$category->id],
            ['PATCH', '/api/admin/categories/'.$category->id], ['DELETE', '/api/admin/categories/'.$category->id],
        ];
        foreach ($actions as [$method, $url]) {
            $this->json($method, $url)->assertUnauthorized();
        }
        foreach ([['student', 'active'], ['instructor', 'active'], ['admin', 'suspended']] as [$role, $status]) {
            $this->app['auth']->forgetGuards();
            $this->actingAs(User::factory()->create(['role' => $role, 'status' => $status]), 'web');
            foreach ($actions as [$method, $url]) {
                $this->json($method, $url, ['name' => 'Attempt', 'slug' => 'attempt'])->assertForbidden();
            }
        }
        $this->assertDatabaseHas('categories', ['id' => $category->id, 'name' => 'Development']);
        $this->assertDatabaseCount('categories', 1);
    }

    public function test_missing_categories_return_not_found_for_an_admin(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web');
        foreach (['GET', 'PUT', 'PATCH', 'DELETE'] as $method) {
            $this->json($method, '/api/admin/categories/99999', ['name' => 'Example', 'slug' => 'example'])->assertNotFound();
        }
    }

    public function test_stateful_category_writes_require_csrf(): void
    {
        $this->app['env'] = 'local';
        $this->actingAs(User::factory()->create(['role' => 'admin']), 'web')->withHeader('Origin', 'http://localhost:5173');
        $body = ['name' => 'Development', 'slug' => 'development'];
        $this->withSession(['_token' => 'known-csrf'])->postJson('/api/admin/categories', $body)->assertStatus(419);
        $this->withSession(['_token' => 'known-csrf'])->withHeader('X-CSRF-TOKEN', 'known-csrf')
            ->postJson('/api/admin/categories', $body)->assertCreated();
    }
}
