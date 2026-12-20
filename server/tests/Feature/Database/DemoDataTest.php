<?php

namespace Tests\Feature\Database;

use App\Models\Category;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\InstructorProfile;
use App\Models\Lesson;
use App\Models\LessonProgress;
use App\Models\Order;
use App\Models\Resource;
use App\Models\Review;
use App\Models\ReviewReport;
use App\Models\Submission;
use App\Models\Subscription;
use App\Models\Task;
use App\Models\User;
use Database\Seeders\DemoAccountsSeeder;
use Database\Seeders\DemoDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;
use LogicException;
use Tests\TestCase;

class DemoDataTest extends TestCase
{
    use RefreshDatabase;
    private const TABLES = [
        'users', 'instructor_profiles', 'categories', 'courses', 'lessons', 'resources', 'tasks',
        'orders', 'enrollments', 'lesson_progress', 'submissions', 'reviews', 'review_reports', 'subscriptions',
    ];

    public function test_demo_data_is_repeatable_and_usable_through_the_apis(): void
    {
        Http::preventStrayRequests();
        Notification::fake();

        $this->seed(DemoDataSeeder::class);
        $counts = $this->counts();
        foreach ($counts as $table => $count) {
            $this->assertGreaterThan(0, $count, "No fixture rows in $table.");
        }

        $admin = User::query()->where('email', 'admin@trenedu.test')->sole();
        $demoInstructor = User::query()->where('email', 'instructor@trenedu.test')->sole();
        $demoInstructor->instructorProfile->update(['headline' => 'Edited after first seed']);
        $this->seed(DemoDataSeeder::class);
        $this->assertSame($counts, $this->counts());
        $this->assertSame('Edited after first seed', $demoInstructor->instructorProfile()->sole()->headline);
        $this->assertSame($admin->id, $demoInstructor->instructorProfile()->sole()->approved_by);
        $this->assertDatabaseCount('personal_access_tokens', 0);
        $this->assertDatabaseCount('password_reset_tokens', 0);
        $this->assertDatabaseCount('jobs', 0);

        Notification::assertNothingSent();
        $this->assertTrue(Hash::check(DemoAccountsSeeder::PASSWORD, $admin->password));
        $this->getJson('/api/courses')->assertOk()->assertJsonCount(3, 'data');

        $student = User::query()->where('email', 'student@trenedu.test')->sole();
        $this->postJson('/login', ['email' => $student->email, 'password' => DemoAccountsSeeder::PASSWORD])
            ->assertOk()->assertJsonPath('data.id', $student->id);
        $course = Course::query()->where('slug', 'demo-laravel-api-foundations')->sole();
        $lesson = $course->lessons()->where('position', 1)->sole();
        $this->signInAs($student)->getJson('/api/student/dashboard')->assertOk()
            ->assertJsonPath('meta.enrolled_courses_total', 2)
            ->assertJsonPath('meta.upcoming_tasks_total', 2);
        $this->getJson("/api/student/courses/{$course->id}/lessons/{$lesson->id}/resources")
            ->assertOk()->assertJsonPath('data.0.title', 'Demo lesson worksheet');
        $this->signInAs($demoInstructor)->getJson('/api/instructor/dashboard')->assertOk()
            ->assertJsonPath('data.totals.pending_submissions', 1)
            ->assertJsonPath('data.earnings.0.instructor_earnings', '51.20');
        $this->getJson('/api/instructor/subscriptions')->assertOk()->assertJsonPath('data.0.is_premium', true);
        $this->signInAs($admin)->getJson('/api/admin/dashboard')->assertOk()
            ->assertJsonPath('data.totals.orders.total', 6)
            ->assertJsonPath('data.platform_revenue.0.platform_fees', '12.80');
    }

    public function test_factories_create_models_and_keep_related_fixtures_consistent(): void
    {
        foreach ([User::class, InstructorProfile::class, Category::class, Course::class, Lesson::class, Resource::class,
            Task::class, Order::class, Enrollment::class, LessonProgress::class, Submission::class, Review::class,
            ReviewReport::class, Subscription::class] as $model) {
            $this->assertTrue($model::factory()->create()->exists);
        }

        $order = Order::factory()->completed()->create(['amount' => '24.99']);
        $paid = Enrollment::factory()->forOrder($order)->create();
        $this->assertSame($order->student_id, $paid->student_id);
        $this->assertSame($order->course_id, $paid->course_id);
        $this->assertSame('5.00', $order->platform_fee);
        $this->assertSame('19.99', $order->instructor_earning);

        $progress = LessonProgress::factory()->incomplete()->create();
        $this->assertSame($progress->enrollment->course_id, $progress->lesson->course_id);
        $this->assertNull($progress->completed_at);

        $task = Task::factory()->quiz(true)->create();
        $attempt = Submission::factory()->for($task)->create();
        $this->assertSame('b', $attempt->answers['q1']);
        $this->assertNotEmpty($attempt->answers['q2']);
        $this->assertDatabaseHas('enrollments', [
            'course_id' => $task->lesson->course_id,
            'student_id' => $attempt->student_id,
        ]);
    }

    public function test_demo_data_refuses_non_local_and_non_testing_environments(): void
    {
        $this->app['env'] = 'production';

        try {
            (new DemoDataSeeder())->run();
            $this->fail('Demo seeding unexpectedly ran in production.');
        } catch (LogicException $exception) {
            $this->assertSame('Demo seeders require the local or testing environment.', $exception->getMessage());
            $this->assertDatabaseCount('users', 0);
        } finally {
            $this->app['env'] = 'testing';
        }
    }

    private function counts(): array
    {
        $counts = [];
        foreach (self::TABLES as $table) {
            $counts[$table] = DB::table($table)->count();
        }

        return $counts;
    }

    private function signInAs(User $user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->actingAs($user, 'web');
    }
}
