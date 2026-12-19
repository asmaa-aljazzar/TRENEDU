<?php

namespace Tests\Feature\Dashboard;

use App\Models\Category;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StudentDashboardTest extends TestCase
{
    use RefreshDatabase;

    private const URL = '/api/student/dashboard';

    public function test_assignment_index_is_paginated_and_scoped_to_accessible_courses(): void
    {
        [$category, $owner, $student] = $this->fixtures();
        $first = $this->course($category, $owner, 'assignment-first');
        $second = $this->course($category, $owner, 'assignment-second');
        $revoked = $this->course($category, $owner, 'assignment-revoked');
        $foreign = $this->course($category, $owner, 'assignment-foreign');
        foreach ([$first, $second] as $course) {
            $course->enrollments()->create(['student_id' => $student->id]);
        }
        $revoked->enrollments()->create(['student_id' => $student->id, 'status' => 'revoked', 'revoked_at' => now()]);
        $foreign->enrollments()->create(['student_id' => User::factory()->create()->id]);

        $lesson = $first->lessons()->create(['title' => 'First lesson', 'position' => 1]);
        $dated = $this->task($lesson, 'Past due', now()->subDay());
        $lesson->tasks()->create(['title' => 'Quiz', 'type' => 'quiz']);
        $deleted = $first->lessons()->create(['title' => 'Removed lesson', 'position' => 2]);
        $this->task($deleted, 'Removed lesson assignment', null);
        $deleted->delete();
        $this->task($lesson, 'Removed assignment', null)->delete();
        $undated = $this->task($second->lessons()->create(['title' => 'Second lesson', 'position' => 1]), 'Undated', null);
        foreach ([$revoked, $foreign] as $course) {
            $this->task($course->lessons()->create(['title' => 'Unavailable lesson', 'position' => 1]), 'Unavailable assignment', null);
        }

        $url = '/api/student/assignments';
        $this->getJson($url)->assertUnauthorized();
        $this->signInAs($student)->getJson($url.'?per_page=1')->assertOk()
            ->assertJsonPath('meta.total', 2)->assertJsonPath('data.0.id', $dated->id);
        $this->getJson($url.'?per_page=1&page=2')->assertOk()
            ->assertJsonPath('data.0.id', $undated->id);
        $this->getJson($url.'?course='.$second->id)->assertOk()
            ->assertJsonCount(1, 'data')->assertJsonPath('data.0.course.id', $second->id);
        $this->getJson($url.'?course='.$foreign->id)->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_dashboard_scopes_courses_and_computes_progress_using_live_lessons(): void
    {
        [$category, $owner, $student] = $this->fixtures();
        $course = $this->course($category, $owner, 'current');
        $enrollment = $course->enrollments()->create(['student_id' => $student->id, 'enrolled_at' => now()]);
        $done = $course->lessons()->create(['title' => 'Done', 'position' => 1]);
        $course->lessons()->create(['title' => 'Still open', 'position' => 2]);
        $deletedLesson = $course->lessons()->create(['title' => 'Deleted', 'position' => 3]);
        $deletedLesson->delete();

        $completed = $this->course($category, $owner, 'completed');
        $completed->enrollments()->create([
            'student_id' => $student->id, 'status' => 'completed', 'enrolled_at' => now()->subDay(), 'completed_at' => now(),
        ]);
        $otherCourse = $this->course($category, $owner, 'other-student');
        $otherStudent = User::factory()->create();
        $otherCourse->enrollments()->create(['student_id' => $otherStudent->id]);
        $foreignLesson = $otherCourse->lessons()->create(['title' => 'Another course', 'position' => 1]);
        foreach ([$done, $deletedLesson, $foreignLesson] as $lesson) {
            $enrollment->lessonProgress()->create(['lesson_id' => $lesson->id, 'completed_at' => now()]);
        }

        $revoked = $this->course($category, $owner, 'revoked');
        $revoked->enrollments()->create(['student_id' => $student->id, 'status' => 'revoked', 'revoked_at' => now()]);
        $archived = $this->course($category, $owner, 'archived', 'archived');
        $archived->enrollments()->create(['student_id' => $student->id]);
        $deleted = $this->course($category, $owner, 'deleted');
        $deleted->enrollments()->create(['student_id' => $student->id]);
        $deleted->delete();

        $this->signInAs($student)->getJson(self::URL)->assertOk()
            ->assertJsonPath('meta.enrolled_courses_total', 2)->assertJsonCount(2, 'data.enrolled_courses')
            ->assertJsonPath('meta.completed_courses_total', 1)
            ->assertJsonPath('meta.lesson_progress.total', 2)
            ->assertJsonPath('meta.lesson_progress.completed', 1)
            ->assertJsonCount(7, 'meta.learning_activity')
            ->assertJsonPath('meta.learning_activity.6.completed_lessons', 1)
            ->assertJsonPath('data.enrolled_courses.0.enrollment_id', $enrollment->id)
            ->assertJsonPath('data.enrolled_courses.0.progress.total_lessons', 2)
            ->assertJsonPath('data.enrolled_courses.0.progress.completed_lessons', 1)
            ->assertJsonPath('data.enrolled_courses.0.progress.completion_percentage', 50)
            ->assertJsonPath('data.enrolled_courses.1.status', 'completed')
            ->assertJsonPath('data.enrolled_courses.1.progress.completion_percentage', 0);
    }

    public function test_upcoming_tasks_are_visible_unsubmitted_and_sorted_across_all_accessible_courses(): void
    {
        $this->travelTo(now()->startOfDay());
        [$category, $owner, $student] = $this->fixtures();
        $course = $this->course($category, $owner, 'newest');
        $course->enrollments()->create(['student_id' => $student->id, 'enrolled_at' => now()]);
        $lesson = $course->lessons()->create(['title' => 'Lesson', 'position' => 1]);
        $sameDeadline = $this->task($lesson, 'Same deadline', now()->addDay());
        $this->task($lesson, 'Overdue', now()->subSecond());
        $this->task($lesson, 'Undated', null);
        $this->task($lesson, 'Outside window', now()->addDays(2)->addSecond());
        $this->task($lesson, 'Deleted task', now()->addMinute())->delete();
        $submitted = $this->task($lesson, 'Already submitted', now()->addMinute());
        $submitted->submissions()->create(['student_id' => $student->id, 'status' => 'graded', 'grade' => 30, 'submitted_at' => now()]);
        $deletedLesson = $course->lessons()->create(['title' => 'Deleted lesson', 'position' => 2]);
        $this->task($deletedLesson, 'Hidden under deleted lesson', now()->addMinute());
        $deletedLesson->delete();

        $older = $this->course($category, $owner, 'older');
        $older->enrollments()->create([
            'student_id' => $student->id, 'status' => 'completed', 'enrolled_at' => now()->subDay(),
        ]);
        $olderLesson = $older->lessons()->create(['title' => 'Older course lesson', 'position' => 1]);
        $first = $this->task($olderLesson, 'Due now', now());
        $first->submissions()->create(['student_id' => User::factory()->create()->id, 'submitted_at' => now()]);
        $secondTie = $this->task($olderLesson, 'Second on same deadline', now()->addDay());
        $boundary = $this->task($olderLesson, 'Last included', now()->addDays(2));

        $revoked = $this->course($category, $owner, 'revoked');
        $revoked->enrollments()->create(['student_id' => $student->id, 'revoked_at' => now()]);
        $this->task($revoked->lessons()->create(['title' => 'Revoked course lesson', 'position' => 1]), 'Revoked task', now());
        $archived = $this->course($category, $owner, 'archived', 'archived');
        $archived->enrollments()->create(['student_id' => $student->id]);
        $this->task($archived->lessons()->create(['title' => 'Archived lesson', 'position' => 1]), 'Archived task', now());
        $unenrolled = $this->course($category, $owner, 'unenrolled');
        $this->task($unenrolled->lessons()->create(['title' => 'Unenrolled lesson', 'position' => 1]), 'Unenrolled task', now());

        $this->signInAs($student)->getJson(self::URL.'?course_limit=1&task_limit=4&due_within_days=2')->assertOk()
            ->assertJsonCount(1, 'data.enrolled_courses')->assertJsonPath('meta.enrolled_courses_total', 2)
            ->assertJsonPath('data.enrolled_courses.0.course.id', $course->id)
            ->assertJsonPath('meta.upcoming_tasks_total', 4)
            ->assertJsonPath('meta.assignment_counts.total', 8)
            ->assertJsonPath('meta.assignment_counts.graded', 1)
            ->assertJsonPath('meta.assignment_counts.in_review', 0)
            ->assertJsonPath('meta.assignment_counts.remaining', 7)
            ->assertJsonPath('data.upcoming_tasks.0.id', $first->id)
            ->assertJsonPath('data.upcoming_tasks.0.course.id', $older->id)
            ->assertJsonPath('data.upcoming_tasks.1.id', $sameDeadline->id)
            ->assertJsonPath('data.upcoming_tasks.2.id', $secondTie->id)
            ->assertJsonPath('data.upcoming_tasks.3.id', $boundary->id)
            ->assertJsonMissingPath('data.upcoming_tasks.0.questions');
        $this->getJson(self::URL.'?task_limit=1&due_within_days=2')->assertOk()
            ->assertJsonCount(1, 'data.upcoming_tasks')->assertJsonPath('meta.upcoming_tasks_total', 4);
    }

    public function test_dashboard_authorizes_learners_and_validates_limits(): void
    {
        $this->getJson(self::URL)->assertUnauthorized();
        foreach ([User::factory()->unverified()->create(), User::factory()->create(['status' => 'suspended']),
            User::factory()->create(['role' => 'admin'])] as $blocked) {
            $this->signInAs($blocked)->getJson(self::URL)->assertForbidden();
        }

        $this->signInAs(User::factory()->create())
            ->getJson(self::URL.'?course_limit=0&task_limit=51&due_within_days=91&student_id=1')
            ->assertUnprocessable()->assertJsonValidationErrors(['course_limit', 'task_limit', 'due_within_days', 'student_id']);
        $empty = $this->getJson(self::URL)->assertOk()
            ->assertJsonCount(0, 'data.enrolled_courses')->assertJsonCount(0, 'data.upcoming_tasks')
            ->assertJsonPath('meta.enrolled_courses_total', 0)->assertJsonPath('meta.upcoming_tasks_total', 0);
        $this->assertStringContainsString('no-store', $empty->headers->get('Cache-Control'));
    }

    public function test_instructor_learners_can_read_the_dashboard_for_other_instructors_courses(): void
    {
        [$category, $owner] = $this->fixtures();
        $instructor = User::factory()->create(['role' => 'instructor']);
        $own = $this->course($category, $instructor, 'own');
        $own->enrollments()->create(['student_id' => $instructor->id]);
        $other = $this->course($category, $owner, 'other');
        $other->enrollments()->create(['student_id' => $instructor->id]);

        $this->signInAs($instructor)->getJson(self::URL)->assertOk()
            ->assertJsonPath('meta.enrolled_courses_total', 1)
            ->assertJsonPath('data.enrolled_courses.0.course.id', $other->id);
    }

    private function fixtures(): array
    {
        return [
            Category::create(['name' => 'Development', 'slug' => 'development']),
            User::factory()->create(['role' => 'instructor']),
            User::factory()->create(),
        ];
    }

    private function course(Category $category, User $owner, string $slug, string $status = 'published'): Course
    {
        return $owner->courses()->create([
            'title' => $slug, 'slug' => $slug, 'category_id' => $category->id,
            'status' => $status, 'description' => 'Course description',
        ]);
    }

    private function task(Lesson $lesson, string $title, ?\DateTimeInterface $due): Task
    {
        return $lesson->tasks()->create(['title' => $title, 'type' => 'assignment', 'due_at' => $due]);
    }

    private function signInAs(User $user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->actingAs($user, 'web');
    }
}
