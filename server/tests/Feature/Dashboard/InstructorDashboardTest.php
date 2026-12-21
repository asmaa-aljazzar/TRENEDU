<?php

namespace Tests\Feature\Dashboard;

use App\Models\Category;
use App\Models\Course;
use App\Models\Submission;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InstructorDashboardTest extends TestCase
{
    use RefreshDatabase;

    private const URL = '/api/instructor/dashboard';

    public function test_dashboard_requires_an_active_approved_instructor_and_valid_input(): void
    {
        $this->getJson(self::URL)->assertUnauthorized();
        $this->getJson('/api/instructor/submissions/pending')->assertUnauthorized();
        $unapproved = User::factory()->create(['role' => 'instructor']);
        $unapproved->instructorProfile()->create(['approval_status' => 'pending']);
        $suspended = $this->instructor(['status' => 'suspended']);

        foreach ([$unapproved, $suspended, User::factory()->create(), User::factory()->create(['role' => 'admin'])] as $blocked) {
            $this->signInAs($blocked)->getJson(self::URL)->assertForbidden();
            $this->getJson('/api/instructor/submissions/pending')->assertForbidden();
        }

        $this->signInAs($this->instructor())
            ->getJson(self::URL.'?course_limit=0&enrollment_limit=51&submission_limit=bad&earnings_from=2026-12-17&earnings_to=2026-12-16&instructor_id=1')
            ->assertUnprocessable()->assertJsonValidationErrors([
                'course_limit', 'enrollment_limit', 'submission_limit', 'earnings_to', 'instructor_id',
            ]);
        $this->getJson(self::URL.'?earnings_from=2026-02-30')->assertUnprocessable()
            ->assertJsonValidationErrors('earnings_from');

        $empty = $this->getJson(self::URL)->assertOk()
            ->assertJsonPath('data.totals.courses.total', 0)
            ->assertJsonPath('data.totals.enrollments.total', 0)
            ->assertJsonPath('data.totals.pending_submissions', 0)
            ->assertJsonCount(0, 'data.courses')->assertJsonCount(0, 'data.recent_enrollments')
            ->assertJsonCount(0, 'data.pending_submissions')->assertJsonCount(0, 'data.earnings');
        $this->assertStringContainsString('no-store', $empty->headers->get('Cache-Control'));
    }

    public function test_previews_are_scoped_to_owned_courses_and_totals_ignore_preview_limits(): void
    {
        $owner = $this->instructor();
        $other = $this->instructor();
        $category = Category::create(['name' => 'Development', 'slug' => 'development']);
        $student = User::factory()->create();
        $secondStudent = User::factory()->create();
        $published = $this->course($category, $owner, 'published', 'published');
        $draft = $this->course($category, $owner, 'draft', 'draft');
        $archived = $this->course($category, $owner, 'archived', 'archived');
        $deleted = $this->course($category, $owner, 'deleted');
        $foreign = $this->course($category, $other, 'foreign');
        $published->updated_at = now()->addSecond();
        $published->save(['timestamps' => false]);

        $recent = $published->enrollments()->create(['student_id' => $student->id, 'enrolled_at' => now()]);
        $published->enrollments()->create(['student_id' => $secondStudent->id, 'status' => 'completed', 'enrolled_at' => now()->subDay()]);
        $archived->enrollments()->create(['student_id' => $student->id, 'status' => 'revoked', 'enrolled_at' => now()->subDay()]);
        $deleted->enrollments()->create(['student_id' => $student->id]);
        $foreign->enrollments()->create(['student_id' => $student->id]);

        $pending = $this->submission($this->task($archived), $student, ['submitted_at' => now()->subHours(2)]);
        $this->submission($this->task($published), $student, ['submitted_at' => now()->subHour()]);
        $this->submission($this->task($published), $student, ['status' => 'graded', 'grade' => 100]);
        $this->submission($this->task($foreign), $student, ['submitted_at' => now()->subDays(5)]);
        $this->submission($this->task($deleted), $student);
        $deleted->delete();
        $deletedLessonTask = $this->task($draft);
        $this->submission($deletedLessonTask, $student);
        $deletedLessonTask->lesson->delete();
        $deletedTask = $this->task($draft);
        $this->submission($deletedTask, $student);
        $deletedTask->delete();

        $this->signInAs($owner)->getJson(self::URL.'?course_limit=1&enrollment_limit=1&submission_limit=1')
            ->assertOk()->assertJsonPath('data.totals.courses.total', 3)
            ->assertJsonPath('data.totals.courses.archived', 1)
            ->assertJsonPath('data.totals.enrollments.total', 3)
            ->assertJsonPath('data.totals.enrollments.revoked', 1)
            ->assertJsonPath('data.totals.pending_submissions', 2)
            ->assertJsonCount(1, 'data.courses')->assertJsonPath('data.courses.0.id', $published->id)
            ->assertJsonPath('data.courses.0.enrollments_count', 2)
            ->assertJsonCount(1, 'data.recent_enrollments')->assertJsonPath('data.recent_enrollments.0.id', $recent->id)
            ->assertJsonMissingPath('data.recent_enrollments.0.order_id')
            ->assertJsonCount(1, 'data.pending_submissions')->assertJsonPath('data.pending_submissions.0.id', $pending->id)
            ->assertJsonPath('data.pending_submissions.0.course_id', $archived->id)
            ->assertJsonMissingPath('data.pending_submissions.0.answers')
            ->assertJsonMissingPath('data.pending_submissions.0.file_url');

        $queue = '/api/instructor/submissions/pending';
        $this->getJson($queue.'?per_page=1')->assertOk()
            ->assertJsonPath('meta.total', 2)->assertJsonPath('meta.last_page', 2)
            ->assertJsonPath('data.0.id', $pending->id)
            ->assertJsonPath('data.0.student_name', $student->name)
            ->assertJsonPath('data.0.submitted_at', $pending->submitted_at->toISOString())
            ->assertJsonMissingPath('data.0.answers');
        $this->getJson($queue.'?per_page=1&page=2')->assertOk()
            ->assertJsonCount(1, 'data')->assertJsonPath('data.0.course_id', $published->id);
        $this->getJson($queue.'?per_page=101')->assertUnprocessable()->assertJsonValidationErrors('per_page');
    }

    public function test_earnings_use_completed_unrefunded_orders_by_currency_and_inclusive_utc_dates(): void
    {
        $owner = $this->instructor();
        $other = $this->instructor();
        $category = Category::create(['name' => 'Development', 'slug' => 'development']);
        $course = $this->course($category, $owner, 'live', 'published');
        $deleted = $this->course($category, $owner, 'deleted');
        $foreign = $this->course($category, $other, 'foreign');
        $student = User::factory()->create();
        $body = ['completed_at' => '2026-12-17 12:00:00'];

        $this->order($course, $student, ['completed_at' => '2026-12-17 00:00:00']);
        $this->order($deleted, $student, ['completed_at' => '2026-12-17 23:59:59']);
        $deleted->delete();
        $this->order($course, $student, ['currency' => 'EUR', 'amount' => '10.01', 'platform_fee' => '2.00', 'instructor_earning' => '8.01'] + $body);
        $this->order($course, $student, ['completed_at' => '2026-12-18 00:00:00']);
        $this->order($course, $student, ['status' => 'refunded', 'refunded_at' => '2026-12-18 00:00:00'] + $body);
        $this->order($course, $student, ['status' => 'pending'] + $body);
        $this->order($course, $student, ['completed_at' => null]);
        $this->order($course, $student, ['refunded_at' => '2026-12-18 00:00:00'] + $body);
        $this->order($foreign, $student, $body);

        $this->signInAs($owner)->getJson(self::URL.'?earnings_from=2026-12-17&earnings_to=2026-12-17')->assertOk()
            ->assertJsonPath('meta.earnings_timezone', 'UTC')
            ->assertJsonCount(2, 'data.earnings')
            ->assertJsonPath('data.earnings.0.currency', 'EUR')
            ->assertJsonPath('data.earnings.0.instructor_earnings', '8.01')
            ->assertJsonPath('data.earnings.1.currency', 'USD')
            ->assertJsonPath('data.earnings.1.paid_orders', 2)
            ->assertJsonPath('data.earnings.1.gross_sales', '49.98')
            ->assertJsonPath('data.earnings.1.platform_fees', '10.00')
            ->assertJsonPath('data.earnings.1.instructor_earnings', '39.98');

        $this->getJson(self::URL)->assertOk()->assertJsonPath('data.earnings.1.paid_orders', 3)
            ->assertJsonPath('data.earnings.1.instructor_earnings', '59.97');
    }

    private function instructor(array $attributes = []): User
    {
        $user = User::factory()->create($attributes + ['role' => 'instructor']);
        $user->instructorProfile()->create(['approval_status' => 'approved']);

        return $user;
    }

    private function course(Category $category, User $owner, string $slug, string $status = 'published'): Course
    {
        return $owner->courses()->create([
            'title' => $slug, 'slug' => $slug, 'category_id' => $category->id,
            'status' => $status, 'description' => 'Course description',
        ]);
    }

    private function task(Course $course): Task
    {
        $lesson = $course->lessons()->create(['title' => 'Lesson', 'position' => $course->lessons()->withTrashed()->count() + 1]);

        return $lesson->tasks()->create(['title' => 'Take-home task', 'type' => 'assignment']);
    }

    private function submission(Task $task, User $student, array $attributes = []): Submission
    {
        return $task->submissions()->create($attributes + [
            'student_id' => $student->id, 'submitted_at' => now(), 'answers' => ['text' => 'private work'],
            'file_url' => 'https://example.com/work.pdf',
        ]);
    }

    private function order(Course $course, User $student, array $attributes): void
    {
        $course->orders()->create($attributes + [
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
