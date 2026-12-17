<?php

namespace Tests\Feature\Review;

use App\Models\Category;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ReviewReportTest extends TestCase
{
    use RefreshDatabase;

    public function test_eligible_learner_and_course_owner_can_report_once_each(): void
    {
        [$course, $author, $owner, $learner] = $this->scenario();
        $review = $course->reviews()->create(['student_id' => $author->id, 'rating' => 3]);
        $path = "courses/{$course->id}/reviews/{$review->id}/reports";
        $url = "/api/student/$path";
        $payload = ['reason' => 'The review contains unrelated promotional text.'];

        $this->postJson($url, $payload)->assertUnauthorized();
        $this->signInAs($author)->postJson($url, $payload)->assertForbidden();
        $this->signInAs(User::factory()->create())->postJson($url, $payload)->assertForbidden();
        $this->signInAs($learner)->postJson($url, ['reason' => ' ', 'reporter_id' => null, 'status' => 'resolved'])
            ->assertUnprocessable()->assertJsonValidationErrors(['reason', 'reporter_id', 'status']);

        $this->postJson($url, $payload)->assertCreated()
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.review_id', $review->id)
            ->assertJsonMissingPath('data.reporter_id')
            ->assertJsonMissingPath('data.resolved_by');
        $this->postJson($url, $payload)->assertConflict();
        $this->getJson('/api/admin/review-reports')->assertForbidden();

        $this->signInAs($owner)->postJson("/api/instructor/$path", $payload)->assertCreated();
        $this->assertDatabaseHas('review_reports', ['review_id' => $review->id, 'reporter_id' => $owner->id]);
        $this->assertDatabaseCount('review_reports', 2);
    }

    public function test_hidden_reviews_cross_course_ids_and_other_instructors_are_rejected(): void
    {
        [$course, $author, $owner, $learner] = $this->scenario();
        $review = $course->reviews()->create(['student_id' => $author->id, 'rating' => 3, 'is_hidden' => true]);
        $payload = ['reason' => 'Promotional text'];
        $path = "courses/{$course->id}/reviews/{$review->id}/reports";

        $this->signInAs($learner)->postJson("/api/student/$path", $payload)->assertForbidden();
        $this->signInAs($owner)->postJson("/api/instructor/$path", $payload)->assertForbidden();

        $review->update(['is_hidden' => false]);
        $outsider = User::factory()->create(['role' => 'instructor']);
        $outsider->instructorProfile()->create(['approval_status' => 'approved']);
        $this->signInAs($outsider)->postJson("/api/instructor/$path", $payload)->assertForbidden();

        $other = $owner->courses()->create([
            'category_id' => $course->category_id,
            'title' => 'Other',
            'slug' => 'other',
            'description' => 'Other',
            'status' => 'published',
        ]);
        $this->signInAs($learner)
            ->postJson("/api/student/courses/{$other->id}/reviews/{$review->id}/reports", $payload)->assertNotFound();
        $this->assertDatabaseCount('review_reports', 0);
    }

    public function test_admin_can_review_and_finalize_reports_without_changing_review_visibility(): void
    {
        [$course, $author, $owner, $learner] = $this->scenario();
        $review = $course->reviews()->create(['student_id' => $author->id, 'rating' => 3, 'comment' => 'Example']);
        $first = $review->reports()->create(['reporter_id' => $learner->id, 'reason' => 'Spam', 'status' => 'pending']);
        $second = $review->reports()->create(['reporter_id' => $owner->id, 'reason' => 'Other', 'status' => 'pending']);
        $base = '/api/admin/review-reports';
        $url = "$base/{$first->id}";

        $this->signInAs($owner)->patchJson($url, ['status' => 'resolved'])->assertForbidden();
        $admin = User::factory()->create(['role' => 'admin']);
        $this->signInAs($admin)->getJson("$base?per_page=1")->assertOk()
            ->assertJsonCount(1, 'data')->assertJsonPath('meta.total', 2);
        $this->getJson($url)->assertOk()->assertJsonPath('data.reporter_id', $learner->id)
            ->assertJsonPath('data.review.comment', 'Example')->assertJsonPath('data.review.course_id', $course->id)
            ->assertJsonPath('data.resolved_at', null);
        $this->getJson("$base?status=invalid")->assertUnprocessable()->assertJsonValidationErrors('status');
        $this->patchJson($url, ['status' => 'pending', 'resolved_by' => $owner->id, 'is_hidden' => true])
            ->assertUnprocessable()->assertJsonValidationErrors(['status', 'resolved_by', 'is_hidden']);

        $response = $this->patchJson($url, ['status' => 'resolved'])->assertOk()
            ->assertJsonPath('data.status', 'resolved')->assertJsonPath('data.resolved_by', $admin->id);
        $this->assertNotNull($response->json('data.resolved_at'));
        $this->travel(1)->hours();
        $this->signInAs(User::factory()->create(['role' => 'admin']))
            ->patchJson($url, ['status' => 'resolved'])->assertOk()
            ->assertJsonPath('data.resolved_at', $response->json('data.resolved_at'))
            ->assertJsonPath('data.resolved_by', $admin->id);
        $this->patchJson($url, ['status' => 'dismissed'])->assertConflict();
        $this->patchJson("$base/{$second->id}", ['status' => 'dismissed'])->assertOk()
            ->assertJsonPath('data.status', 'dismissed');
        $this->getJson($base)->assertOk()->assertJsonCount(0, 'data');
        $this->getJson("$base?status=resolved")->assertOk()->assertJsonCount(1, 'data');
        $this->getJson("$base?status=all")->assertOk()->assertJsonCount(2, 'data');
        $this->assertFalse($review->fresh()->is_hidden);
    }

    public function test_pending_report_prevents_review_deletion_until_admin_decides(): void
    {
        [$course, $author, , $learner] = $this->scenario();
        $review = $course->reviews()->create(['student_id' => $author->id, 'rating' => 3]);
        $report = $review->reports()->create(['reporter_id' => $learner->id, 'reason' => 'Spam', 'status' => 'pending']);
        $url = "/api/student/courses/{$course->id}/reviews/{$review->id}";

        $this->signInAs($author)->deleteJson($url)->assertConflict();
        $this->assertDatabaseHas('review_reports', ['id' => $report->id, 'status' => 'pending']);
        $this->signInAs(User::factory()->create(['role' => 'admin']))
            ->patchJson("/api/admin/review-reports/{$report->id}", ['status' => 'dismissed'])->assertOk();
        $this->signInAs($author)->deleteJson($url)->assertNoContent();
        $this->assertDatabaseMissing('review_reports', ['id' => $report->id]);
    }

    private function signInAs(User $user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->actingAs($user, 'web');
    }

    private function scenario(): array
    {
        $owner = User::factory()->create(['role' => 'instructor']);
        $owner->instructorProfile()->create(['approval_status' => 'approved']);
        $category = Category::create(['name' => 'Development', 'slug' => 'development']);
        $course = $owner->courses()->create([
            'category_id' => $category->id,
            'title' => 'Laravel',
            'slug' => 'laravel',
            'description' => 'Learn Laravel',
            'status' => 'published',
        ]);
        $author = User::factory()->create();
        $learner = User::factory()->create();
        $course->enrollments()->create(['student_id' => $author->id]);
        $course->enrollments()->create(['student_id' => $learner->id]);

        return [$course, $author, $owner, $learner];
    }
}
