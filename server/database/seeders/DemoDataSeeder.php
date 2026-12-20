<?php

namespace Database\Seeders;

use App\Models\User;
use Database\Factories\CategoryFactory;
use Database\Factories\CourseFactory;
use Database\Factories\EnrollmentFactory;
use Database\Factories\LessonFactory;
use Database\Factories\LessonProgressFactory;
use Database\Factories\OrderFactory;
use Database\Factories\ResourceFactory;
use Database\Factories\ReviewFactory;
use Database\Factories\ReviewReportFactory;
use Database\Factories\SubmissionFactory;
use Database\Factories\SubscriptionFactory;
use Database\Factories\TaskFactory;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use LogicException;

class DemoDataSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment('local', 'testing')) {
            throw new LogicException('Demo seeders require the local or testing environment.');
        }

        DB::transaction(function (): void {
            $this->call(DemoAccountsSeeder::class);

            $admin = $this->account('admin');
            $owner = $this->account('instructor');
            $sandbox = $this->account('instructor.sandbox');
            $pending = $this->account('instructor.pending');
            $student = $this->account('student');
            $second = $this->account('student.second');
            $new = $this->account('student.new');

            $courses = $this->catalog($owner, $sandbox);
            [$lessons, $tasks] = $this->content($courses);
            $enrollments = $this->commerce($courses, $student, $second, $new);
            $this->learning($enrollments, $lessons, $tasks, $student, $second);
            $this->reviews($courses, $student, $second, $owner, $admin);
            $this->subscriptions($owner, $pending);
        });
    }

    private function account(string $alias): User
    {
        return User::withTrashed()->where('email', $alias.'@trenedu.test')->firstOrFail();
    }

    private function catalog(User $owner, User $sandbox): array
    {
        $web = $this->fixture(CategoryFactory::new(), ['slug' => 'demo-web-development'], ['name' => 'Web Development']);
        $data = $this->fixture(CategoryFactory::new(), ['slug' => 'demo-databases'], ['name' => 'Databases']);
        $catalog = [
            'laravel' => [$owner, $web, 'Laravel API Foundations', 'published', '0.00', 'beginner', 'Build REST endpoints, validate requests, and test them.'],
            'react' => [$owner, $web, 'React and Sanctum Integration', 'published', '49.00', 'intermediate', 'Connect a React app to a Laravel API with cookie authentication.'],
            'mysql' => [$sandbox, $data, 'Practical MySQL for Laravel', 'published', '29.00', 'intermediate', 'Design queryable schemas and inspect execution plans.'],
            'draft' => [$owner, $web, 'Testing Laravel Policies', 'draft', '0.00', 'intermediate', 'Build authorization tests for a course platform.'],
            'review' => [$sandbox, $web, 'Production API Observability', 'pending_review', '0.00', 'advanced', 'Track request context, errors, and service health.'],
            'rejected' => [$owner, $data, 'Query Tuning Workshop', 'rejected', '19.00', 'advanced', 'Measure query performance using repeatable examples.'],
            'archived' => [$owner, $web, 'Legacy API Workshop', 'archived', '15.00', 'all_levels', 'Historical workshop for enrollment and order views.'],
        ];

        $courses = [];
        foreach ($catalog as $key => [$instructor, $category, $title, $status, $price, $level, $description]) {
            $courses[$key] = $this->fixture(
                CourseFactory::new()->for($instructor, 'instructor')->for($category),
                ['slug' => 'demo-'.str($title)->slug()],
                [
                    'title' => $title, 'description' => $description, 'status' => $status,
                    'price' => $price, 'level' => $level,
                    'published_at' => in_array($status, ['published', 'archived'], true) ? now()->subDays(20) : null,
                ]
            );
        }

        return $courses;
    }

    private function content(array $courses): array
    {
        // Public teaching videos make seeded lessons playable in the student course player.
        $videos = [
            'laravel' => 'Yi1NfLkflyU',
            'react' => 'SqcY0GlETPk',
            'mysql' => 'ER8oKX5myE0',
        ];
        $outline = [
            'laravel' => ['Build your first route', 'Validate and test a request'],
            'react' => ['Start a Sanctum session', 'Load the course dashboard'],
            'mysql' => ['Design a course schema', 'Find missing indexes'],
            'draft' => ['Write an ownership policy'],
            'review' => ['Track errors with request context'],
            'rejected' => ['Measure a slow query'],
            'archived' => ['Review a historical API'],
        ];

        $lessons = [];
        foreach ($outline as $key => $titles) {
            foreach ($titles as $index => $title) {
                $lesson = $this->fixture(LessonFactory::new(), [
                    'course_id' => $courses[$key]->id, 'position' => $index + 1,
                ], [
                    'title' => $title,
                    'youtube_id' => $videos[$key] ?? null,
                    'content' => "## $title\n\nFollow the example, then reproduce the result in an API test. Compare the response with the expected status and body.",
                ]);
                if (isset($videos[$key]) && $lesson->youtube_id !== $videos[$key]) {
                    $lesson->update(['youtube_id' => $videos[$key]]);
                }
                $lessons[$key][] = $lesson;
            }

            $this->fixture(ResourceFactory::new(), [
                'lesson_id' => $lessons[$key][0]->id, 'title' => 'Demo lesson worksheet',
            ], ['file_url' => 'https://example.com/trenedu/'.$key.'/worksheet.pdf']);
        }

        $tasks = [
            'quiz' => $this->fixture(TaskFactory::new()->quiz(), [
                'lesson_id' => $lessons['laravel'][0]->id, 'title' => 'HTTP status quiz',
            ], ['due_at' => now()->subDay()]),
            'assignment' => $this->fixture(TaskFactory::new(), [
                'lesson_id' => $lessons['laravel'][1]->id, 'title' => 'Test a validation error',
            ], ['due_at' => now()->addDays(3), 'instructions' => 'Submit a request body that produces a 422 and explain the result.']),
            'mixed' => $this->fixture(TaskFactory::new()->quiz(true), [
                'lesson_id' => $lessons['react'][0]->id, 'title' => 'Sanctum integration quiz',
            ], ['due_at' => now()->addDays(5)]),
        ];

        return [$lessons, $tasks];
    }

    private function commerce(array $courses, User $student, User $second, User $new): array
    {
        $react = $this->fixture(OrderFactory::new()->completed(), ['stripe_session_id' => 'cs_demo_react_completed'], [
            'student_id' => $student->id, 'course_id' => $courses['react']->id, 'completed_at' => now()->subDays(6),
        ]);
        $legacy = $this->fixture(OrderFactory::new()->completed(), ['stripe_session_id' => 'cs_demo_legacy_completed'], [
            'student_id' => $second->id, 'course_id' => $courses['archived']->id, 'completed_at' => now()->subDays(18),
        ]);
        $refund = $this->fixture(OrderFactory::new()->refunded(), ['stripe_session_id' => 'cs_demo_mysql_refunded'], [
            'student_id' => $student->id, 'course_id' => $courses['mysql']->id,
            'completed_at' => now()->subDays(4), 'refunded_at' => now()->subDays(2),
        ]);
        foreach (['pending', 'failed', 'cancelled'] as $status) {
            $this->fixture(OrderFactory::new(), ['stripe_session_id' => 'cs_demo_mysql_'.$status], [
                'student_id' => $new->id, 'course_id' => $courses['mysql']->id, 'status' => $status,
            ]);
        }

        return [
            'free' => $this->fixture(EnrollmentFactory::new(), [
                'student_id' => $student->id, 'course_id' => $courses['laravel']->id,
            ]),
            'completed' => $this->fixture(EnrollmentFactory::new()->completed(), [
                'student_id' => $second->id, 'course_id' => $courses['laravel']->id,
            ]),
            'paid' => $this->fixture(EnrollmentFactory::new()->forOrder($react), [
                'student_id' => $student->id, 'course_id' => $courses['react']->id,
            ]),
            'legacy' => $this->fixture(EnrollmentFactory::new()->forOrder($legacy)->completed(), [
                'student_id' => $second->id, 'course_id' => $courses['archived']->id,
            ]),
            'revoked' => $this->fixture(EnrollmentFactory::new()->forOrder($refund)->revoked('refund'), [
                'student_id' => $student->id, 'course_id' => $courses['mysql']->id,
            ], ['revoked_at' => $refund->refunded_at]),
        ];
    }

    private function learning(array $enrollments, array $lessons, array $tasks, User $student, User $second): void
    {
        $this->fixture(LessonProgressFactory::new(), [
            'enrollment_id' => $enrollments['free']->id, 'lesson_id' => $lessons['laravel'][0]->id,
        ], ['completed_at' => now()->subDays(2)]);
        $this->fixture(LessonProgressFactory::new()->incomplete(), [
            'enrollment_id' => $enrollments['free']->id, 'lesson_id' => $lessons['laravel'][1]->id,
        ]);
        foreach ($lessons['laravel'] as $lesson) {
            $this->fixture(LessonProgressFactory::new(), [
                'enrollment_id' => $enrollments['completed']->id, 'lesson_id' => $lesson->id,
            ], ['completed_at' => $enrollments['completed']->completed_at]);
        }

        $this->fixture(SubmissionFactory::new()->graded(100), [
            'task_id' => $tasks['quiz']->id, 'student_id' => $student->id, 'attempt_number' => 1,
        ], ['submitted_at' => now()->subDays(2), 'graded_at' => now()->subDays(2)]);
        $this->fixture(SubmissionFactory::new(), [
            'task_id' => $tasks['assignment']->id, 'student_id' => $second->id, 'attempt_number' => 1,
        ], ['submitted_at' => now()->subHours(12)]);
    }

    private function reviews(array $courses, User $student, User $second, User $owner, User $admin): void
    {
        $visible = $this->fixture(ReviewFactory::new(), [
            'student_id' => $student->id, 'course_id' => $courses['laravel']->id,
        ], ['rating' => 4, 'comment' => 'The validation examples were useful.']);
        $hidden = $this->fixture(ReviewFactory::new()->hidden(), [
            'student_id' => $second->id, 'course_id' => $courses['laravel']->id,
        ], ['rating' => 3, 'comment' => 'Example review held for moderation.']);
        $this->fixture(ReviewReportFactory::new(), ['review_id' => $visible->id, 'reporter_id' => $second->id]);
        $this->fixture(ReviewReportFactory::new()->resolved($admin), [
            'review_id' => $hidden->id, 'reporter_id' => $owner->id,
        ]);
        $this->fixture(ReviewReportFactory::new()->dismissed($admin), [
            'review_id' => $visible->id, 'reporter_id' => $owner->id,
        ]);
    }

    private function subscriptions(User $owner, User $pending): void
    {
        $this->fixture(SubscriptionFactory::new()->premiumActive(), [
            'instructor_id' => $owner->id, 'plan' => 'premium_monthly',
        ]);
        $this->fixture(SubscriptionFactory::new(), [
            'instructor_id' => $pending->id, 'plan' => 'premium_yearly',
        ], ['status' => 'past_due', 'starts_at' => now()->subYear(), 'current_period_ends_at' => now()->subDay()]);
    }

    private function fixture(Factory $factory, array $identity, array $attributes = []): Model
    {
        $model = $factory->newModel();
        $query = $model->newQuery();

        if (in_array(SoftDeletes::class, class_uses_recursive($model), true)) {
            $query->withTrashed();
        }

        return $query->where($identity)->first() ?? $factory->create($identity + $attributes);
    }
}
