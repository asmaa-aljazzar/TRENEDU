<?php

namespace Tests\Feature\Catalog;

use App\Models\Category;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CourseCatalogTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_profiles_include_approved_instructors_without_published_courses(): void
    {
        [$category, $instructor] = $this->fixtures();
        $instructor->instructorProfile()->updateOrCreate([], [
            'approval_status' => 'approved', 'headline' => 'Teaching SQL', 'bio' => 'Public bio',
        ]);
        $this->course($category, $instructor, 'hidden-draft', ['status' => 'draft']);
        $pending = User::factory()->create(['role' => 'instructor']);
        $pending->instructorProfile()->create(['approval_status' => 'pending']);
        $suspended = User::factory()->create(['role' => 'instructor', 'status' => 'suspended']);
        $suspended->instructorProfile()->create(['approval_status' => 'approved']);

        $this->getJson('/api/instructors')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $instructor->id)->assertJsonPath('data.0.published_courses_count', 0)
            ->assertJsonMissingPath('data.0.bio');
        $this->getJson('/api/instructors/'.$instructor->id)->assertOk()
            ->assertJsonPath('data.headline', 'Teaching SQL')->assertJsonPath('data.bio', 'Public bio')
            ->assertJsonMissingPath('data.email')->assertJsonMissingPath('data.approval_status');
        $this->getJson('/api/instructors/'.$pending->id)->assertNotFound();
        $this->getJson('/api/instructors/'.$suspended->id)->assertNotFound();

        $this->course($category, $instructor, 'public-course');
        $this->course($category, $suspended, 'suspended-instructors-course');
        $this->getJson('/api/courses/public-course')->assertJsonPath('data.instructor.has_public_profile', true);
        $this->getJson('/api/courses/suspended-instructors-course')->assertJsonPath('data.instructor.has_public_profile', false);
    }

    public function test_public_instructor_ratings_only_include_visible_reviews_on_public_courses(): void
    {
        [$category, $instructor] = $this->fixtures();
        $instructor->instructorProfile()->create(['approval_status' => 'approved']);
        $course = $this->course($category, $instructor, 'portrait-lighting');
        $draft = $this->course($category, $instructor, 'private-draft', ['status' => 'draft']);
        $deletedCourse = $this->course($category, $instructor, 'deleted-course');
        $anotherInstructor = User::factory()->instructor()->create();
        $otherCourse = $this->course($category, $anotherInstructor, 'another-course');

        foreach ([
            [$course, 'Lina Haddad', 5, 'Framing became much clearer.', false, false],
            [$course, 'Noor Sami', 4, 'Clear lighting notes.', false, false],
            [$course, 'Hidden Reviewer', 1, 'Hidden review', true, false],
            [$course, 'Deleted Reviewer', 1, 'Deleted reviewer', false, true],
            [$draft, 'Draft Reviewer', 1, 'Draft course review', false, false],
            [$deletedCourse, 'Archived Reviewer', 1, 'Deleted course review', false, false],
            [$otherCourse, 'Other Reviewer', 1, 'Another instructor’s review', false, false],
        ] as [$reviewedCourse, $name, $rating, $comment, $hidden, $deleted]) {
            $student = User::factory()->create(['name' => $name]);
            $reviewedCourse->reviews()->create([
                'student_id' => $student->id, 'rating' => $rating, 'comment' => $comment, 'is_hidden' => $hidden,
                'instructor_rating' => $name === 'Noor Sami' ? 3 : null,
            ]);
            if ($deleted) {
                $student->delete();
            }
        }
        $deletedCourse->delete();

        $this->getJson('/api/instructors/'.$instructor->id)->assertOk()
            ->assertJsonPath('data.average_rating', 4.5)
            ->assertJsonPath('data.instructor_rating', 3)
            ->assertJsonPath('data.review_count', 2)
            ->assertJsonCount(2, 'data.recent_reviews')
            ->assertJsonPath('data.recent_reviews.0.author', 'Noor')
            ->assertJsonPath('data.recent_reviews.1.comment', 'Framing became much clearer.')
            ->assertJsonMissingPath('data.recent_reviews.0.student_id');
    }

    public function test_guests_can_browse_and_view_only_published_courses_and_public_fields(): void
    {
        [$category, $instructor] = $this->fixtures();
        $course = $this->course($category, $instructor, 'public-course', [
            'description' => str_repeat('Public course description. ', 20),
            'intro_youtube_id' => 'dQw4w9WgXcQ',
            'ai_review_note' => 'Confidential editorial note',
        ]);
        Lesson::create(['course_id' => $course->id, 'title' => 'Private lesson', 'position' => 1]);
        foreach (['draft', 'pending_review', 'rejected', 'archived'] as $status) {
            $this->course($category, $instructor, $status, ['status' => $status]);
        }
        $this->course($category, $instructor, 'deleted-course')->delete();

        $this->getJson('/api/courses?status=draft')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'public-course')
            ->assertJsonMissingPath('data.0.description')->assertJsonMissingPath('data.0.intro_youtube_id');

        $this->getJson('/api/courses/public-course')->assertOk()
            ->assertJsonPath('data.description', $course->description)
            ->assertJsonPath('data.intro_youtube_id', 'dQw4w9WgXcQ')
            ->assertJsonPath('data.category.slug', $category->slug)
            ->assertJsonPath('data.instructor.name', $instructor->name)
            ->assertJsonMissingPath('data.instructor.email')
            ->assertJsonMissingPath('data.ai_review_note')
            ->assertJsonMissingPath('data.lessons');

        foreach (['draft', 'pending_review', 'rejected', 'archived', 'deleted-course', 'missing'] as $slug) {
            $this->getJson('/api/courses/'.$slug)->assertNotFound();
        }

        $instructor->delete();
        $this->getJson('/api/courses/public-course')->assertOk()->assertJsonPath('data.instructor', null);
        $this->getJson('/api/courses?instructor_id='.$instructor->id)->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_filters_combine_and_price_sort_is_stable_across_pages(): void
    {
        [$category, $instructor] = $this->fixtures();
        $anotherCategory = Category::create(['name' => 'Design', 'slug' => 'design']);
        $anotherInstructor = User::factory()->create(['role' => 'instructor']);
        $filters = ['language' => 'ar', 'level' => 'advanced'];
        $older = $this->course($category, $instructor, 'older', $filters + ['price' => '15.00']);
        $newer = $this->course($category, $instructor, 'newer', $filters + ['price' => '15.00']);
        $this->course($category, $instructor, 'too-expensive', $filters + ['price' => '30.00']);
        $this->course($category, $instructor, 'free-course', $filters + ['price' => '0.00']);
        $this->course($anotherCategory, $instructor, 'other-category', $filters + ['price' => '15.00']);
        $this->course($category, $anotherInstructor, 'other-instructor', $filters + ['price' => '15.00']);
        $this->course($category, $instructor, 'default-language-and-level', ['price' => '15.00']);

        $query = http_build_query([
            'category_id' => $category->id, 'instructor_id' => $instructor->id,
            'language' => 'ar', 'level' => 'advanced', 'pricing' => 'paid', 'min_price' => '10.00',
            'max_price' => '20.00', 'sort' => 'price_asc', 'per_page' => 1,
        ]);
        $page = $this->getJson('/api/courses?'.$query)->assertOk()->assertJsonPath('meta.total', 2)
            ->assertJsonPath('data.0.id', $newer->id)->assertJsonPath('data.0.price', '15.00');
        $this->assertStringContainsString('pricing=paid', $page->json('links.next'));
        $this->getJson('/api/courses?'.$query.'&page=2')->assertOk()->assertJsonPath('data.0.id', $older->id);
        $this->getJson('/api/courses?pricing=free')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.is_free', true);
        $this->getJson('/api/courses?sort=price_desc')->assertOk()->assertJsonPath('data.0.slug', 'too-expensive');
    }

    public function test_search_is_case_insensitive_literal_and_cannot_include_unpublished_courses(): void
    {
        [$category, $instructor] = $this->fixtures();
        $this->course($category, $instructor, 'title-match', ['title' => 'Learn SQL_101', 'published_at' => now()->subDay()]);
        $this->course($category, $instructor, 'description-match', ['description' => 'Includes sql_101 examples.']);
        $this->course($category, $instructor, 'not-a-literal-match', ['title' => 'Learn SQLX101']);
        $this->course($category, $instructor, 'unpublished-match', ['description' => 'SQL_101', 'status' => 'draft']);

        $this->getJson('/api/courses?search=sql_101')->assertOk()->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.slug', 'description-match')->assertJsonPath('data.1.slug', 'title-match');
        $this->getJson('/api/courses?search=%25')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson('/api/courses?category_id=99999')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_catalog_rejects_invalid_filters_and_pagination(): void
    {
        $this->getJson('/api/courses?level=expert&pricing=unknown&language=english&sort=bad&min_price=20&max_price=10&page=0&per_page=101')
            ->assertUnprocessable()->assertJsonValidationErrors([
                'level', 'pricing', 'language', 'sort', 'max_price', 'page', 'per_page',
            ]);
        $this->getJson('/api/courses?max_price=-1&category_id=0&instructor_id[]=1&search=')
            ->assertUnprocessable()->assertJsonValidationErrors(['max_price', 'category_id', 'instructor_id', 'search']);
    }

    private function fixtures(): array
    {
        return [
            Category::create(['name' => 'Development', 'slug' => 'development']),
            User::factory()->create(['role' => 'instructor']),
        ];
    }

    private function course(Category $category, User $instructor, string $slug, array $attributes = []): Course
    {
        return $instructor->courses()->create($attributes + [
            'title' => $slug,
            'slug' => $slug,
            'description' => 'Course description.',
            'category_id' => $category->id,
            'status' => 'published',
            'published_at' => now(),
        ]);
    }
}
