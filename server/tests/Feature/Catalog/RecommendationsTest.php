<?php

namespace Tests\Feature\Catalog;

use App\Models\Course;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RecommendationsTest extends TestCase
{
    use RefreshDatabase;

    public function test_recommendations_prioritize_own_history_and_exclude_ineligible_courses(): void
    {
        $url = '/api/student/recommendations';
        $student = User::factory()->create(['locale' => 'en']);
        $other = User::factory()->create();
        $history = Course::factory()->published()->create();
        $history->enrollments()->create(['student_id' => $student->id]);
        $related = Course::factory()->published()->create(['category_id' => $history->category_id]);
        $popular = Course::factory()->published()->create();
        $popular->enrollments()->create(['student_id' => $other->id]);
        Course::factory()->create(['category_id' => $history->category_id]);
        Course::factory()->published()->create(['category_id' => $history->category_id])->delete();
        $revoked = Course::factory()->published()->create(['category_id' => $history->category_id]);
        $revoked->enrollments()->create(['student_id' => $student->id, 'status' => 'revoked', 'revoked_at' => now()]);
        $suspended = Course::factory()->published()->create(['category_id' => $history->category_id]);
        $suspended->instructor->forceFill(['status' => 'suspended'])->save();

        $this->getJson($url)->assertUnauthorized();
        $this->actingAs($student, 'web')->getJson($url)->assertOk()->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.id', $related->id)->assertJsonPath('data.1.id', $popular->id)
            ->assertJsonMissingPath('data.0.instructor.email')->assertHeader('Cache-Control', 'no-store, private');
        $this->getJson($url.'?student_id='.$other->id)->assertUnprocessable();
        $this->getJson($url.'?limit=31')->assertUnprocessable();

        $new = User::factory()->create(['locale' => 'en']);
        $this->app['auth']->forgetGuards();
        $this->actingAs($new, 'web')->getJson($url.'?limit=1')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $popular->id);
    }
}
