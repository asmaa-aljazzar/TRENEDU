<?php

namespace Tests\Feature\Review;

use App\Models\Category;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CourseReviewTest extends TestCase
{
    use RefreshDatabase;

    public function test_both_ratings_unlock_only_after_the_final_lesson(): void
    {
        [$course, , $student] = $this->scenario();
        $lesson = $course->lessons()->create(['title' => 'Final', 'position' => 2]);
        $url = "/api/student/courses/{$course->id}/reviews";
        $values = ['rating' => 4, 'instructor_rating' => 5, 'instructor_comment' => 'Clear examples'];
        $this->actingAs($student, 'web')->postJson($url, $values)->assertForbidden();
        $course->enrollments()->where('student_id', $student->id)->sole()->lessonProgress()
            ->create(['lesson_id' => $lesson->id, 'completed_at' => now()]);
        $this->postJson($url, ['rating' => 4, 'instructor_rating' => 6])->assertUnprocessable();
        $this->postJson($url, $values)->assertCreated()->assertJsonPath('data.rating', 4)
            ->assertJsonPath('data.instructor_rating', 5)->assertJsonPath('data.instructor_comment', 'Clear examples');
    }

    public function test_enrolled_student_can_create_read_update_and_delete_one_review(): void
    {
        [$course, , $student] = $this->scenario();
        $url = "/api/student/courses/{$course->id}/reviews";

        $progress = $course->enrollments()->where('student_id', $student->id)->sole()->lessonProgress()->sole();
        $progress->update(['completed_at' => null]);
        $this->actingAs($student, 'web')->postJson($url, ['rating' => 5])->assertForbidden();
        $progress->update(['completed_at' => now()]);

        $this->postJson($url, ['rating' => 5])
            ->assertCreated()
            ->assertJsonPath('data.is_mine', true)
            ->assertJsonPath('data.is_hidden', false)
            ->assertJsonPath('data.comment', null)
            ->assertJsonMissingPath('data.student_id');

        $review = $course->reviews()->sole();
        $item = "$url/{$review->id}";
        $this->postJson($url, ['rating' => 2])->assertConflict();
        $this->getJson($item)->assertOk()->assertJsonPath('data.rating', 5);
        $this->patchJson($item, ['comment' => 'Clear explanations.'])->assertOk()
            ->assertJsonPath('data.rating', 5)->assertJsonPath('data.comment', 'Clear explanations.');
        $this->putJson($item, ['rating' => 3])->assertOk()
            ->assertJsonPath('data.rating', 3)->assertJsonPath('data.comment', null);
        $this->deleteJson($item)->assertNoContent();
        $this->assertDatabaseCount('reviews', 0);
    }

    public function test_review_eligibility_ownership_and_validation_are_enforced(): void
    {
        [$course, $owner, $student] = $this->scenario();
        $url = "/api/student/courses/{$course->id}/reviews";
        $this->postJson($url, ['rating' => 5])->assertUnauthorized();
        $this->as(User::factory()->unverified()->create())->postJson($url, ['rating' => 5])->assertForbidden();
        $this->as(User::factory()->create())->postJson($url, ['rating' => 5])->assertForbidden();
        $this->as($owner)->postJson($url, ['rating' => 5])->assertForbidden();

        $this->as($student)->postJson($url, [
            'rating' => 6,
            'comment' => str_repeat('x', 2001),
            'is_hidden' => false,
            'student_id' => null,
            'course_id' => $course->id,
        ])->assertUnprocessable()->assertJsonValidationErrors(['rating', 'comment', 'is_hidden', 'student_id', 'course_id']);
        $this->getJson("$url?per_page=101")->assertUnprocessable()->assertJsonValidationErrors('per_page');

        $review = $course->reviews()->create(['student_id' => $student->id, 'rating' => 5]);
        $item = "$url/{$review->id}";
        $other = User::factory()->create();
        $course->enrollments()->create(['student_id' => $other->id]);
        $this->as($other)->patchJson($item, ['rating' => 1])->assertForbidden();
        $this->deleteJson($item)->assertForbidden();

        $course->enrollments()->where('student_id', $student->id)
            ->update(['status' => 'revoked', 'revoked_at' => now()]);
        $this->as($student)->patchJson($item, ['rating' => 1])->assertForbidden();
        $course->update(['status' => 'draft']);
        $this->getJson($url)->assertForbidden();
        $this->assertSame(5, $review->fresh()->rating);
    }

    public function test_only_admin_can_hide_and_restore_a_review_and_visibility_is_enforced(): void
    {
        [$course, $owner, $student] = $this->scenario();
        $review = $course->reviews()->create(['student_id' => $student->id, 'rating' => 5]);
        $learnerUrl = "/api/student/courses/{$course->id}/reviews";
        $instructorUrl = "/api/instructor/courses/{$course->id}/reviews";
        $adminUrl = "/api/admin/courses/{$course->id}/reviews";
        $visibility = "$adminUrl/{$review->id}/visibility";

        $this->as($owner)->getJson($instructorUrl)->assertOk()->assertJsonCount(1, 'data');
        $this->patchJson($visibility, ['is_hidden' => true])->assertForbidden();
        $outsider = User::factory()->create(['role' => 'instructor']);
        $outsider->instructorProfile()->create(['approval_status' => 'approved']);
        $this->as($outsider)->getJson($instructorUrl)->assertForbidden();

        $admin = User::factory()->create(['role' => 'admin']);
        $this->as($admin)->patchJson($visibility, ['is_hidden' => true, 'rating' => 1])
            ->assertUnprocessable()->assertJsonValidationErrors('rating');
        $this->patchJson($visibility, ['is_hidden' => true])->assertOk()
            ->assertJsonPath('data.is_hidden', true)->assertJsonPath('data.rating', 5);
        $this->getJson($adminUrl)->assertOk()->assertJsonPath('data.0.is_hidden', true);

        $this->as($owner)->getJson($instructorUrl)->assertOk()->assertJsonCount(0, 'data');
        $spectator = User::factory()->create();
        $this->as($spectator)->getJson($learnerUrl)->assertOk()->assertJsonCount(0, 'data');
        $this->getJson("$learnerUrl/{$review->id}")->assertForbidden();
        $this->as($student)->getJson($learnerUrl)->assertOk()->assertJsonPath('data.0.is_hidden', true);
        $this->deleteJson("$learnerUrl/{$review->id}")->assertConflict();
        $this->patchJson("$learnerUrl/{$review->id}", ['rating' => 4])->assertOk()
            ->assertJsonPath('data.is_hidden', true);

        $this->as($admin)->patchJson($visibility, ['is_hidden' => false])->assertOk()
            ->assertJsonPath('data.is_hidden', false);
        $this->as($spectator)->getJson($learnerUrl)->assertOk()->assertJsonPath('data.0.rating', 4);
    }

    public function test_nested_bindings_reject_cross_course_reviews_and_instructor_can_review_as_learner(): void
    {
        [$course, $owner, $student] = $this->scenario();
        $review = $course->reviews()->create(['student_id' => $student->id, 'rating' => 5]);
        $other = $owner->courses()->create([
            'category_id' => $course->category_id,
            'title' => 'Other Course',
            'slug' => 'other-course',
            'description' => 'Other',
            'status' => 'published',
        ]);
        $path = "courses/{$other->id}/reviews/{$review->id}";
        $this->as($student)->getJson("/api/student/$path")->assertNotFound();
        $this->patchJson("/api/student/$path", ['rating' => 1])->assertNotFound();
        $this->deleteJson("/api/student/$path")->assertNotFound();
        $this->as(User::factory()->create(['role' => 'admin']))
            ->patchJson("/api/admin/$path/visibility", ['is_hidden' => true])->assertNotFound();

        $learner = User::factory()->create(['role' => 'instructor']);
        $course->enrollments()->create(['student_id' => $learner->id, 'status' => 'completed', 'completed_at' => now()])
            ->lessonProgress()->create(['lesson_id' => $course->lessons()->sole()->id, 'completed_at' => now()]);
        $this->as($learner)->postJson("/api/student/courses/{$course->id}/reviews", ['rating' => 4])->assertCreated();
    }

    private function as(User $user): static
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
        $student = User::factory()->create();
        $lesson = $course->lessons()->create(['title' => 'First lesson', 'position' => 1]);
        $course->enrollments()->create(['student_id' => $student->id])
            ->lessonProgress()->create(['lesson_id' => $lesson->id, 'completed_at' => now()]);

        return [$course, $owner, $student];
    }
}
