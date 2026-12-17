<?php

namespace Tests\Feature;

use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class DatabaseSchemaTest extends TestCase
{
    use DatabaseMigrations;

    public function test_a_student_cannot_enroll_in_the_same_course_twice(): void
    {
        [$studentId, $courseId] = $this->createCourseAndStudent();

        DB::table('enrollments')->insert([
            'student_id' => $studentId,
            'course_id' => $courseId,
        ]);

        $this->expectException(QueryException::class);

        DB::table('enrollments')->insert([
            'student_id' => $studentId,
            'course_id' => $courseId,
        ]);
    }

    public function test_a_submission_cannot_reference_a_missing_task(): void
    {
        [$studentId] = $this->createCourseAndStudent();

        $this->expectException(QueryException::class);

        DB::table('submissions')->insert([
            'student_id' => $studentId,
            'task_id' => 999999,
        ]);
    }

    public function test_a_course_with_purchase_history_cannot_be_permanently_deleted(): void
    {
        [$studentId, $courseId] = $this->createCourseAndStudent();

        DB::table('orders')->insert([
            'student_id' => $studentId,
            'course_id' => $courseId,
            'amount' => 100,
            'platform_fee' => 20,
            'instructor_earning' => 80,
        ]);

        $this->expectException(QueryException::class);

        DB::table('courses')->where('id', $courseId)->delete();
    }

    private function createCourseAndStudent(): array
    {
        $instructorId = DB::table('users')->insertGetId([
            'name' => 'Instructor',
            'email' => 'instructor@example.com',
            'password' => 'test-only-placeholder',
            'role' => 'instructor',
        ]);

        $studentId = DB::table('users')->insertGetId([
            'name' => 'Student',
            'email' => 'student@example.com',
            'password' => 'test-only-placeholder',
        ]);

        $categoryId = DB::table('categories')->insertGetId([
            'name' => 'Development',
            'slug' => 'development',
        ]);

        $courseId = DB::table('courses')->insertGetId([
            'instructor_id' => $instructorId,
            'category_id' => $categoryId,
            'title' => 'Laravel Basics',
            'slug' => 'laravel-basics',
            'description' => 'An introductory course.',
        ]);

        return [$studentId, $courseId];
    }
}
