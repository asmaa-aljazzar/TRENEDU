<?php

namespace Tests\Feature\Dashboard;

use App\Models\Category;
use App\Models\Course;
use App\Models\Order;
use App\Models\Review;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminDashboardTest extends TestCase
{
    use RefreshDatabase;

    private const URL = '/api/admin/dashboard';

    public function test_only_active_admins_can_view_the_dashboard_and_filters_are_validated(): void
    {
        $this->getJson(self::URL)->assertUnauthorized();
        $instructor = User::factory()->create(['role' => 'instructor']);
        $instructor->instructorProfile()->create(['approval_status' => 'approved']);

        foreach ([$instructor, User::factory()->create(),
            User::factory()->create(['role' => 'admin', 'status' => 'suspended'])] as $blocked) {
            $this->signInAs($blocked)->getJson(self::URL)->assertForbidden();
        }

        $this->signInAs(User::factory()->create(['role' => 'admin']))
            ->getJson(self::URL.'?user_limit=0&course_limit=bad&enrollment_limit=51&order_limit=0&revenue_from=2026-12-17&revenue_to=2026-12-16')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['user_limit', 'course_limit', 'enrollment_limit', 'order_limit', 'revenue_to']);
        $this->getJson(self::URL.'?revenue_from=2026-02-30')->assertUnprocessable()
            ->assertJsonValidationErrors('revenue_from');

        $response = $this->getJson(self::URL)->assertOk()
            ->assertJsonPath('data.totals.users.total', 4)
            ->assertJsonPath('data.totals.users.by_role.admin', 2)
            ->assertJsonPath('data.totals.users.by_status.suspended', 1)
            ->assertJsonPath('data.totals.courses.total', 0)
            ->assertJsonPath('data.totals.enrollments.total', 0)
            ->assertJsonPath('data.totals.orders.total', 0)
            ->assertJsonCount(0, 'data.platform_revenue');
        $this->assertStringContainsString('no-store', $response->headers->get('Cache-Control'));
    }

    public function test_global_totals_and_previews_keep_history_without_returning_payment_identifiers(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $firstOwner = User::factory()->create(['role' => 'instructor']);
        $secondOwner = User::factory()->create(['role' => 'instructor']);
        $student = User::factory()->create(['created_at' => now()->addMinute()]);
        $deletedStudent = User::factory()->create(['created_at' => now()->addMinutes(2)]);
        $category = Category::create(['name' => 'Development', 'slug' => 'development']);
        $first = $this->course($category, $firstOwner, 'first', 'published');
        $second = $this->course($category, $secondOwner, 'second', 'draft');
        $deleted = $this->course($category, $firstOwner, 'deleted', 'archived');

        $enrolledAt = now();
        $first->enrollments()->create([
            'student_id' => $student->id, 'status' => 'active', 'enrolled_at' => $enrolledAt,
        ]);
        $second->enrollments()->create([
            'student_id' => $student->id, 'status' => 'completed', 'enrolled_at' => $enrolledAt,
        ]);
        $recentEnrollment = $deleted->enrollments()->create([
            'student_id' => $deletedStudent->id, 'status' => 'revoked', 'enrolled_at' => $enrolledAt->copy()->addMinute(),
        ]);

        $this->order($first, $student, ['status' => 'failed']);
        $this->order($second, $student, ['status' => 'pending']);
        $recentOrder = $this->order($deleted, $deletedStudent, [
            'status' => 'refunded', 'refunded_at' => now(), 'stripe_session_id' => 'cs_fixture',
            'stripe_payment_intent_id' => 'pi_fixture',
        ]);
        $deleted->delete();
        $deletedStudent->delete();

        $this->signInAs($admin)->getJson(self::URL.'?user_limit=1&course_limit=1&enrollment_limit=1&order_limit=1')
            ->assertOk()->assertJsonPath('data.totals.users.total', 4)
            ->assertJsonPath('data.totals.users.by_role.instructor', 2)
            ->assertJsonPath('data.totals.courses.total', 2)
            ->assertJsonPath('data.totals.courses.by_status.draft', 1)
            ->assertJsonPath('data.totals.enrollments.total', 3)
            ->assertJsonPath('data.totals.enrollments.by_status.revoked', 1)
            ->assertJsonPath('data.totals.orders.total', 3)
            ->assertJsonPath('data.totals.orders.by_status.refunded', 1)
            ->assertJsonCount(1, 'data.recent_users')->assertJsonPath('data.recent_users.0.id', $student->id)
            ->assertJsonMissingPath('data.recent_users.0.password')
            ->assertJsonCount(1, 'data.recent_courses')->assertJsonPath('data.recent_courses.0.id', $second->id)
            ->assertJsonCount(1, 'data.recent_enrollments')->assertJsonPath('data.recent_enrollments.0.id', $recentEnrollment->id)
            ->assertJsonPath('data.recent_enrollments.0.course.deleted', true)
            ->assertJsonCount(1, 'data.recent_orders')->assertJsonPath('data.recent_orders.0.id', $recentOrder->id)
            ->assertJsonPath('data.recent_orders.0.course_deleted', true)
            ->assertJsonMissingPath('data.recent_orders.0.stripe_session_id')
            ->assertJsonMissingPath('data.recent_orders.0.stripe_payment_intent_id')
            ->assertJsonCount(0, 'data.platform_revenue');
    }

    public function test_platform_revenue_sums_recorded_fees_across_owners_and_currencies(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $firstOwner = User::factory()->create(['role' => 'instructor']);
        $secondOwner = User::factory()->create(['role' => 'instructor']);
        $student = User::factory()->create();
        $category = Category::create(['name' => 'Development', 'slug' => 'development']);
        $first = $this->course($category, $firstOwner, 'first');
        $deleted = $this->course($category, $secondOwner, 'deleted');
        $date = ['completed_at' => '2026-12-17 12:00:00'];

        $this->order($first, $student, ['completed_at' => '2026-12-17 00:00:00']);
        $this->order($deleted, $student, [
            'completed_at' => '2026-12-17 23:59:59', 'amount' => '10.01', 'platform_fee' => '2.00', 'instructor_earning' => '8.01',
        ]);
        $deleted->delete();
        $this->order($first, $student, ['currency' => 'EUR'] + $date);
        $this->order($first, $student, ['completed_at' => '2026-12-16 23:59:59']);
        $this->order($first, $student, ['completed_at' => '2026-12-18 00:00:00']);
        $this->order($first, $student, ['status' => 'pending'] + $date);
        $this->order($first, $student, ['status' => 'refunded', 'refunded_at' => now()] + $date);
        $this->order($first, $student, ['refunded_at' => now()] + $date);
        $this->order($first, $student, ['completed_at' => null]);
        $this->order($first, $student, ['amount' => '0.00', 'platform_fee' => '0.00', 'instructor_earning' => '0.00'] + $date);

        $this->signInAs($admin)->getJson(self::URL.'?revenue_from=2026-12-17&revenue_to=2026-12-17&order_limit=1')
            ->assertOk()->assertJsonPath('meta.revenue_timezone', 'UTC')
            ->assertJsonPath('data.totals.orders.total', 10)->assertJsonCount(1, 'data.recent_orders')
            ->assertJsonCount(2, 'data.platform_revenue')
            ->assertJsonPath('data.platform_revenue.0.currency', 'EUR')
            ->assertJsonPath('data.platform_revenue.0.platform_fees', '5.00')
            ->assertJsonPath('data.platform_revenue.1.currency', 'USD')
            ->assertJsonPath('data.platform_revenue.1.paid_orders', 2)
            ->assertJsonPath('data.platform_revenue.1.gross_sales', '35.00')
            ->assertJsonPath('data.platform_revenue.1.platform_fees', '7.00')
            ->assertJsonPath('data.platform_revenue.1.instructor_earnings', '28.00');

        $this->getJson(self::URL)->assertOk()->assertJsonPath('data.platform_revenue.1.paid_orders', 4)
            ->assertJsonPath('data.platform_revenue.1.platform_fees', '17.00');
    }

    public function test_dashboard_counts_monthly_registrations_and_visible_course_ratings(): void
    {
        $this->travelTo(now('UTC')->setDate(2026, 12, 20)->setTime(12, 0));
        $admin = User::factory()->create(['role' => 'admin', 'created_at' => '2026-12-01']);
        $owner = User::factory()->create(['role' => 'instructor', 'created_at' => '2026-06-30 23:59:59']);
        $student = User::factory()->create(['created_at' => '2026-07-01']);
        $otherStudent = User::factory()->create(['created_at' => '2026-12-20 12:00:01']);
        $category = Category::create(['name' => 'Photography', 'slug' => 'photography']);
        $first = $this->course($category, $owner, 'light');
        $second = $this->course($category, $owner, 'composition');
        $draft = $this->course($category, $owner, 'draft', 'draft');
        $deleted = $this->course($category, $owner, 'deleted');

        Review::factory()->create(['student_id' => $student->id, 'course_id' => $first->id, 'rating' => 5]);
        Review::factory()->create(['student_id' => $student->id, 'course_id' => $second->id, 'rating' => 4]);
        Review::factory()->create(['student_id' => $otherStudent->id, 'course_id' => $first->id, 'rating' => 2]);
        Review::factory()->create(['student_id' => $otherStudent->id, 'course_id' => $second->id, 'rating' => 5, 'is_hidden' => true]);
        Review::factory()->create(['student_id' => $otherStudent->id, 'course_id' => $draft->id, 'rating' => 5]);
        Review::factory()->create(['student_id' => $otherStudent->id, 'course_id' => $deleted->id, 'rating' => 5]);
        $deleted->delete();

        $this->signInAs($admin)->getJson(self::URL)->assertOk()
            ->assertJsonCount(6, 'data.analytics.registrations_by_month')
            ->assertJsonPath('data.analytics.registrations_by_month.0', ['month' => '2026-07', 'total' => 1])
            ->assertJsonPath('data.analytics.registrations_by_month.1', ['month' => '2026-08', 'total' => 0])
            ->assertJsonPath('data.analytics.registrations_by_month.5', ['month' => '2026-12', 'total' => 1])
            ->assertJsonPath('data.analytics.course_ratings.by_stars.2', 1)
            ->assertJsonPath('data.analytics.course_ratings.by_stars.4', 1)
            ->assertJsonPath('data.analytics.course_ratings.by_stars.5', 1)
            ->assertJsonPath('data.analytics.course_ratings.positive_reviewers', 1);
    }

    private function course(Category $category, User $owner, string $slug, string $status = 'published'): Course
    {
        return $owner->courses()->create([
            'title' => $slug, 'slug' => $slug, 'category_id' => $category->id,
            'status' => $status, 'description' => 'Description',
        ]);
    }

    private function order(Course $course, User $student, array $attributes): Order
    {
        return $course->orders()->create($attributes + [
            'student_id' => $student->id, 'currency' => 'USD', 'status' => 'completed',
            'amount' => '24.99', 'platform_fee' => '5.00', 'instructor_earning' => '19.99',
        ]);
    }

    private function signInAs(User $user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->actingAs($user, 'web');
    }
}
