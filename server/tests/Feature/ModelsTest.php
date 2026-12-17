<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Course;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ModelsTest extends TestCase
{
    use RefreshDatabase;

    public function test_relationships_connect_the_learning_billing_and_moderation_records(): void
    {
        $records = $this->createLearningRecords();
        extract($records);

        $this->assertTrue($instructor->instructorProfile->is($profile));
        $this->assertTrue($profile->user->is($instructor));
        $this->assertTrue($profile->approver->is($admin));
        $this->assertTrue($admin->approvedInstructorProfiles->sole()->is($profile));
        $this->assertTrue($instructor->courses->sole()->is($course));
        $this->assertTrue($course->instructor->is($instructor));
        $this->assertTrue($course->category->is($category));
        $this->assertTrue($category->courses->sole()->is($course));
        $this->assertTrue($course->lessons->sole()->is($lesson));
        $this->assertTrue($lesson->course->is($course));
        $this->assertTrue($lesson->resources->sole()->is($resource));
        $this->assertTrue($resource->lesson->is($lesson));
        $this->assertTrue($lesson->tasks->sole()->is($task));
        $this->assertTrue($task->lesson->is($lesson));
        $this->assertTrue($task->submissions->sole()->is($submission));
        $this->assertTrue($submission->task->is($task));
        $this->assertTrue($submission->student->is($student));
        $this->assertTrue($student->submissions->sole()->is($submission));
        $this->assertTrue($student->orders->sole()->is($order));
        $this->assertTrue($order->student->is($student));
        $this->assertTrue($order->course->is($course));
        $this->assertTrue($course->orders->sole()->is($order));
        $this->assertTrue($order->enrollment->is($enrollment));
        $this->assertTrue($enrollment->order->is($order));
        $this->assertTrue($enrollment->student->is($student));
        $this->assertTrue($enrollment->course->is($course));
        $this->assertTrue($student->enrollments->sole()->is($enrollment));
        $this->assertTrue($course->enrollments->sole()->is($enrollment));
        $this->assertTrue($enrollment->lessonProgress->sole()->is($progress));
        $this->assertTrue($lesson->lessonProgress->sole()->is($progress));
        $this->assertTrue($progress->lesson->is($lesson));
        $this->assertTrue($progress->enrollment->is($enrollment));
        $this->assertTrue($student->reviews->sole()->is($review));
        $this->assertTrue($course->reviews->sole()->is($review));
        $this->assertTrue($review->student->is($student));
        $this->assertTrue($review->course->is($course));
        $this->assertTrue($review->reports->sole()->is($report));
        $this->assertTrue($report->review->is($review));
        $this->assertTrue($report->reporter->is($student));
        $this->assertTrue($report->resolver->is($admin));
        $this->assertTrue($student->reviewReports->sole()->is($report));
        $this->assertTrue($admin->resolvedReviewReports->sole()->is($report));
        $this->assertTrue($instructor->subscriptions->sole()->is($subscription));
        $this->assertTrue($subscription->instructor->is($instructor));

        $enrollment->order()->dissociate();
        $enrollment->save();
        $this->assertNull($enrollment->fresh()->order);

        $this->assertCount(1, Course::with('lessons.tasks.submissions')->findOrFail($course->id)
            ->lessons->sole()->tasks->sole()->submissions);
    }

    public function test_casts_preserve_money_json_dates_booleans_and_password_security(): void
    {
        $records = $this->createLearningRecords();
        $course = $records['course']->fresh();
        $order = $records['order']->fresh();
        $task = $records['task']->fresh();
        $submission = $records['submission']->fresh();

        $this->assertSame('19.95', $course->price);
        $this->assertSame('20.00', $order->commission_rate);
        $this->assertSame('3.99', $order->platform_fee);
        $this->assertSame('15.96', $order->instructor_earning);
        $this->assertSame('19.95', $order->amount);
        $this->assertIsArray($task->questions);
        $this->assertSame(['q1' => 'a'], $submission->answers);
        $this->assertSame(80, $submission->grade);
        $this->assertSame(1, $submission->attempt_number);
        $this->assertSame(60, $task->pass_score);
        $this->assertTrue($task->is_ai_generated);
        $this->assertFalse($records['review']->fresh()->is_hidden);
        $this->assertTrue($records['subscription']->fresh()->cancel_at_period_end);
        $this->assertInstanceOf(Carbon::class, $task->due_at);
        $this->assertInstanceOf(Carbon::class, $records['progress']->fresh()->completed_at);
        $this->assertInstanceOf(Carbon::class, $records['profile']->fresh()->approved_at);
        $this->assertNull($order->refunded_at);
        $this->assertArrayNotHasKey('questions', $task->toArray());
        $this->assertArrayNotHasKey('questions', $task->lesson->load('tasks')->toArray()['tasks'][0]);

        $student = $records['student']->fresh();
        $this->assertTrue(Hash::check('test-password', $student->password));
        $this->assertArrayNotHasKey('password', $student->toArray());
        $this->assertArrayNotHasKey('remember_token', $student->toArray());
        $this->assertFalse($student->isFillable('role'));
        $this->assertFalse($student->isFillable('status'));
        $this->assertFalse($student->isFillable('email_verified_at'));
    }

    public function test_soft_deletion_preserves_history_and_filters_normal_queries(): void
    {
        $records = $this->createLearningRecords();

        foreach (['student', 'course', 'lesson', 'task'] as $key) {
            $model = $records[$key];
            $model->delete();
            $this->assertSoftDeleted($model);
            $this->assertNull($model::find($model->id));
        }

        $this->assertTrue($records['order']->fresh()->student->trashed());
        $this->assertTrue($records['order']->fresh()->course->trashed());
        $this->assertTrue($records['submission']->fresh()->task->trashed());
        $this->assertTrue($records['progress']->fresh()->lesson->trashed());
        $this->assertTrue($records['resource']->fresh()->lesson->trashed());
        $this->assertCount(0, $records['category']->fresh()->courses);
        $this->assertCount(0, $records['course']->lessons()->get());

        foreach (['student', 'course', 'lesson', 'task'] as $key) {
            $records[$key]->restore();
            $this->assertNotNull($records[$key]::find($records[$key]->id));
        }
    }

    private function createLearningRecords(): array
    {
        $admin = User::create(['name' => 'Admin', 'email' => 'admin@example.com', 'password' => 'test-password']);
        $admin->role = 'admin';
        $admin->save();
        $instructor = User::create(['name' => 'Instructor', 'email' => 'instructor@example.com', 'password' => 'test-password']);
        $instructor->role = 'instructor';
        $instructor->save();
        $student = User::create(['name' => 'Student', 'email' => 'student@example.com', 'password' => 'test-password']);
        $profile = $instructor->instructorProfile()->create([
            'approval_status' => 'approved', 'approved_by' => $admin->id, 'approved_at' => now(),
        ]);
        $category = Category::create(['name' => 'Development', 'slug' => 'development']);
        $course = $instructor->courses()->create([
            'category_id' => $category->id, 'title' => 'Laravel Basics', 'slug' => 'laravel-basics',
            'description' => 'Introduction', 'price' => '19.95',
        ]);
        $lesson = $course->lessons()->create(['title' => 'First lesson', 'position' => 1]);
        $resource = $lesson->resources()->create(['title' => 'Notes', 'file_url' => 'resources/notes.pdf']);
        $task = $lesson->tasks()->create([
            'title' => 'First quiz', 'type' => 'quiz', 'is_ai_generated' => true, 'due_at' => now()->addDay(),
            'questions' => [['id' => 'q1', 'type' => 'multiple_choice', 'prompt' => 'Choose A',
                'points' => 1, 'options' => [['id' => 'a', 'text' => 'A']], 'correct_option_id' => 'a']],
        ]);
        $order = $student->orders()->create([
            'course_id' => $course->id, 'amount' => '19.95', 'platform_fee' => '3.99',
            'instructor_earning' => '15.96', 'status' => 'completed', 'completed_at' => now(),
        ]);
        $enrollment = $student->enrollments()->create(['course_id' => $course->id, 'order_id' => $order->id]);
        $progress = $enrollment->lessonProgress()->create(['lesson_id' => $lesson->id, 'completed_at' => now()]);
        $submission = $task->submissions()->create([
            'student_id' => $student->id, 'answers' => ['q1' => 'a'],
            'grade' => 80, 'status' => 'graded', 'graded_at' => now(),
        ]);
        $review = $student->reviews()->create(['course_id' => $course->id, 'rating' => 5, 'comment' => 'Useful']);
        $report = $review->reports()->create([
            'reporter_id' => $student->id, 'reason' => 'Example report',
            'resolved_by' => $admin->id, 'resolved_at' => now(), 'status' => 'dismissed',
        ]);
        $subscription = $instructor->subscriptions()->create([
            'status' => 'active', 'starts_at' => now(),
            'current_period_ends_at' => now()->addMonth(), 'cancel_at_period_end' => true,
        ]);

        return compact(
            'admin',
            'instructor',
            'student',
            'profile',
            'category',
            'course',
            'lesson',
            'resource',
            'task',
            'order',
            'enrollment',
            'progress',
            'submission',
            'review',
            'report',
            'subscription'
        );
    }
}
