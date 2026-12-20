# My Courses library

The learner library at `/student/my-courses` shows course covers and categories, lesson counts, and progress based on the signed-in learner’s completions. Learner-instructors use the same page under the My learning heading. Course cards open the existing `/student/browse/:slug` curriculum and retain the return link to the library.

`MyCourses.jsx`, `MyCourses.css`, and `studentCourseData.js` render the library and reuse the paginated enrollment list. The Laravel learner enrollment list includes the course artwork and counts only current lessons. The enrollment model shares that counting rule with the student dashboard. An enrollment regression test covers the response after a completed lesson is deleted.

Run `php artisan migrate` from `server` after updating the project and start Laravel and Vite as usual. The local course-detail error came from the pending `2026_12_20_130000_add_estimated_minutes_to_lessons_table` migration. Applying that migration adds the optional duration column and preserves existing lessons. The Art of Seeing endpoint returned HTTP 200 afterward. The unrelated quiz usage migration was outside this change.

The client build and targeted ESLint passed. Laravel passed 22 enrollment, dashboard, and lesson-progress tests. With the seeded Lina Haddad account in Chrome, all three courses displayed their covers and matching lesson counts, opened their curricula, and linked back to the library. The first lesson showed its YouTube player frame. The library used three columns at 1440px and one at 390px with no horizontal overflow. The empty state linked to the catalog. No seed data changes were required.
