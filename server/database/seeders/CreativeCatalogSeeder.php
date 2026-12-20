<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Course;
use App\Models\Submission;
use App\Models\User;
use Database\Factories\EnrollmentFactory;
use Database\Factories\OrderFactory;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use LogicException;

class CreativeCatalogSeeder extends Seeder
{
    use WithoutModelEvents;

    protected const REPLACE_EXISTING = false;

    public function run(): void
    {
        $connection = DB::connection();
        $password = getenv('TRENEDU_CATALOG_PASSWORD');

        if (! app()->environment('local', 'testing')) {
            throw new LogicException('Creative catalog seeding requires the local or testing environment.');
        }
        if (static::REPLACE_EXISTING && (! app()->environment('local') || $connection->getDriverName() !== 'mysql'
            || ! in_array($connection->getConfig('host'), ['localhost', '127.0.0.1', '::1'], true)
            || $connection->getDatabaseName() !== 'trenedu')) {
            throw new LogicException('Catalog replacement requires the local trenedu MySQL database.');
        }
        if (! static::REPLACE_EXISTING && (User::withTrashed()->exists() || Course::withTrashed()->exists())) {
            $this->command?->info('Creative catalog seed skipped because the database already contains users or courses.');

            return;
        }
        if (! is_string($password) || strlen($password) < 16) {
            throw new LogicException('Set TRENEDU_CATALOG_PASSWORD to a password of at least 16 characters.');
        }

        $catalog = require __DIR__.'/creative-catalog.php';
        foreach ($catalog as $entry) {
            foreach (["catalog/courses/{$entry['image']}.jpg", "catalog/references/{$entry['image']}.mp4"] as $path) {
                if (! is_file(public_path($path))) {
                    throw new LogicException("Missing catalog asset: {$path}");
                }
            }
        }

        $connection->transaction(function () use ($catalog, $password): void {
            if (static::REPLACE_EXISTING) {
                $this->clearRecords();
            }
            $admin = $this->account('Amina Saleh', 'amina.saleh', 'admin', $password);
            $instructors = $this->instructors($admin, $password);
            $students = array_map(
                fn (array $person) => $this->account($person[0], $person[1], 'student', $password),
                [
                    ['Lina Haddad', 'lina.haddad'], ['Omar Khalil', 'omar.khalil'],
                    ['Lea Santos', 'lea.santos'], ['Nour Darwish', 'nour.darwish'],
                    ['Samir Nasser', 'samir.nasser'], ['Yara Matar', 'yara.matar'],
                    ['Mina Farah', 'mina.farah'], ['Adam Fawzi', 'adam.fawzi'],
                ],
            );

            foreach ($catalog as $index => $entry) {
                $this->course($entry, $index, $instructors[$entry['instructor']], $students);
            }

            $this->call(CreativeCatalogReviewsSeeder::class);
        });
    }

    private function clearRecords(): void
    {
        // Delete in foreign-key order so a failed replacement can roll back with constraints enabled.
        foreach ([
            'sessions', 'password_reset_tokens', 'personal_access_tokens',
            'jobs', 'failed_jobs', 'job_batches',
            'review_reports', 'reviews', 'submissions', 'lesson_progress',
            'instructor_settlements', 'instructor_stripe_accounts', 'subscriptions',
            'resources', 'tasks', 'enrollments', 'orders', 'lessons', 'courses',
            'categories', 'instructor_profiles', 'users',
        ] as $table) {
            DB::table($table)->delete();
        }
    }

    private function account(string $name, string $email, string $role, string $password, ?string $image = null): User
    {
        $user = new User;
        $user->forceFill([
            'name' => $name,
            'email' => $email.'@trenedu.test',
            'role' => $role,
            'status' => 'active',
            'password' => $password,
            'avatar' => $image ? "catalog/instructors/{$image}.jpg" : null,
            'email_verified_at' => now()->subDays(80),
            'created_at' => now()->subDays(85),
        ])->save();

        return $user;
    }

    private function instructors(User $admin, string $password): array
    {
        $profiles = [
            'maya' => ['Maya Nasser', 'maya.nasser', 'Documentary photographer and visual artist',
                'Maya works between documentary photography and portraiture. She studies what happens when light crosses an ordinary room and how the same place can read differently from a few steps away. Her classes pair field exercises with careful image selection.'],
            'andre' => ['André Cole', 'andre.cole', 'Director and cinematographer',
                'André directs small-crew films and works behind the camera on narrative and editorial projects. He teaches practical ways to use blocking and coverage so a performance remains readable even when the crew and the schedule are small.'],
            'juno' => ['Juno Park', 'juno.park', 'Film editor and colorist',
                'Juno works across short films, documentary sequences, and editorial campaigns. She teaches editing and color as connected decisions, from establishing a scene’s rhythm to making sure a grade carries the same intent across every shot.'],
        ];

        $instructors = [];
        foreach ($profiles as $image => [$name, $email, $headline, $bio]) {
            if (! is_file(public_path("catalog/instructors/{$image}.jpg"))) {
                throw new LogicException("Missing instructor portrait: {$image}");
            }
            $instructor = $this->account($name, $email, 'instructor', $password, $image);
            $instructor->instructorProfile()->create([
                'headline' => $headline, 'bio' => $bio, 'approval_status' => 'approved',
                'approved_by' => $admin->id, 'approved_at' => now()->subDays(72),
            ]);
            $instructors[$image] = $instructor;
        }

        return $instructors;
    }

    private function course(array $entry, int $index, User $instructor, array $students): void
    {
        $category = Category::firstOrCreate(['slug' => Str::slug($entry['category'])], ['name' => $entry['category']]);
        $publishedAt = now()->subDays(18 + $index * 3);
        $course = $instructor->courses()->create([
            'category_id' => $category->id, 'title' => $entry['title'], 'slug' => Str::slug($entry['title']),
            'description' => $entry['description'], 'level' => $entry['level'], 'price' => $entry['price'],
            'cover_image' => "catalog/courses/{$entry['image']}.jpg", 'status' => 'published',
            'published_at' => $publishedAt, 'created_at' => $publishedAt->copy()->subDays(7),
        ]);

        $lessons = [];
        foreach ($entry['lessons'] as $indexInCourse => [$title, $content]) {
            $position = $indexInCourse + 1;
            $lessons[] = $course->lessons()->create([
                'title' => $title, 'position' => $position, 'content' => $content,
                'youtube_id' => $entry['videos'][$position] ?? null,
            ]);
        }
        $lessons[0]->resources()->create([
            'title' => 'Visual study clip',
            'file_url' => asset("catalog/references/{$entry['image']}.mp4"),
        ]);

        [$prompt, $correct, $second, $third] = $entry['quiz'];
        $choices = [$correct, $second, $third];
        $rotation = $index % count($choices);
        $options = collect(array_merge(array_slice($choices, $rotation), array_slice($choices, 0, $rotation)))
            ->map(fn (string $value, int $i) => ['id' => ['a', 'b', 'c'][$i], 'text' => $value]);
        $answer = $options->firstWhere('text', $correct)['id'];
        $quiz = $lessons[0]->tasks()->create([
            'title' => 'Check your understanding', 'type' => 'quiz', 'questions' => [[
                'id' => 'q1', 'type' => 'multiple_choice', 'prompt' => $prompt,
                'points' => 1, 'options' => $options->all(), 'correct_option_id' => $answer,
            ]],
        ]);
        $project = $lessons[2]->tasks()->create([
            'title' => $entry['project'][0], 'type' => 'assignment', 'instructions' => $entry['project'][1],
            'due_at' => now()->addDays(5 + $index),
        ]);

        $this->activity($course, $lessons, $quiz->id, $project->id, $answer, $students, $index, $entry['image']);
    }

    private function activity(Course $course, array $lessons, int $quiz, int $project, string $answer, array $students, int $index, string $image): void
    {
        $comments = [
            'Changing position around the window made a bigger difference than any camera setting. The final edit helped me see which frames told the same story.',
            'I started marking eye lines before we rolled. It saved us from guessing which shots would cut together.',
            'The exercise with two cuts changed where I held on a reaction. The shorter version finally lets the gesture finish.',
            'Matching the three shots before building a look made it much easier to keep skin tones consistent.',
            'The diagram exercise taught me how far my subject needed to stand from the background with just one key.',
            'Going back to the same corner after the light moved gave me a much more coherent set.',
            'The three-beat outline helped me replace a long introduction with one readable action.',
            'I removed two projects that repeated the same skill. The remaining work feels more like the portfolio I wanted.',
        ];
        $enrolledAt = now()->subDays(9 - $index % 4);
        $finishedAt = $enrolledAt->copy()->addDays(4);
        foreach ([0, 1, 2] as $offset) {
            $student = $students[($index + $offset) % count($students)];
            $details = ['student_id' => $student->id, 'course_id' => $course->id];
            $enrollment = EnrollmentFactory::new();
            if ($course->price !== '0.00') {
                $order = OrderFactory::new()->completed()->create($details + [
                    'created_at' => $enrolledAt, 'completed_at' => $enrolledAt,
                ]);
                $enrollment = $enrollment->forOrder($order);
            }
            if ($offset === 0) {
                $enrollment = $enrollment->completed();
            }
            $record = $enrollment->create($details + [
                'enrolled_at' => $enrolledAt, 'created_at' => $enrolledAt,
                'completed_at' => $offset === 0 ? $finishedAt : null,
            ]);
            foreach (array_slice($lessons, 0, $offset === 0 ? count($lessons) : 1) as $position => $lesson) {
                $record->lessonProgress()->create([
                    'lesson_id' => $lesson->id, 'completed_at' => $enrolledAt->copy()->addDays($position + 1),
                ]);
            }
            Submission::create([
                'task_id' => $quiz, 'student_id' => $student->id, 'answers' => ['q1' => $answer],
                'submitted_at' => $enrolledAt->copy()->addDay(), 'graded_at' => $enrolledAt->copy()->addDay(),
                'grade' => 100, 'status' => 'graded',
            ]);

            if ($offset === 0) {
                $course->reviews()->create([
                    'student_id' => $student->id, 'rating' => $index % 3 === 1 ? 4 : 5,
                    'comment' => $comments[$index], 'created_at' => $finishedAt,
                ]);
                Submission::create([
                    'task_id' => $project, 'student_id' => $student->id, 'submitted_at' => $finishedAt,
                    'file_url' => asset("catalog/courses/{$image}.jpg"),
                    'answers' => ['text' => $comments[$index]],
                    'grade' => $index % 2 === 0 ? 92 - $index : null,
                    'status' => $index % 2 === 0 ? 'graded' : 'submitted',
                    'graded_at' => $index % 2 === 0 ? $finishedAt->copy()->addDay() : null,
                ]);
            }
        }
    }
}
