# Course and lesson authoring

[Instructor Courses](../client/src/pages/instructor/InstructorCourses.jsx) at `/instructor/courses` now shows the course status in the picker and explains why a course is locked. An instructor can create a draft, add lessons, and submit the draft or revised course for administrator review. The course form generates a URL slug when needed, including for titles without Latin letters. It limits new prices to the amounts supported by student Checkout.

Approved instructors can add new lessons to their own published courses. The lessons are immediately available to enrolled students. Courses in review or archived still block lesson creation. Existing edits and deletions of published lessons remain administrator actions. The [lesson policy](../server/app/Policies/LessonPolicy.php) and [lesson creation transaction](../server/app/Http/Controllers/Lesson/LessonController.php) enforce these rules.

A lesson position is optional on creation. When left blank, Laravel locks the course and appends after the highest reserved position, including deleted lessons. Explicit positions still need to be unused. The form keeps the lesson title, optional YouTube link, and optional notes.

The [student course details](../client/src/pages/public/CourseEntry.jsx) show the authored language, level, and price. Enrolled students see the same lesson order and position numbers as the instructor. The lesson route also accepts an older lesson URL when a newly added lesson shares its title.

## Run and verify

1. Start the Laravel API and Vite client, then sign in as an approved instructor and open **Courses & lessons** in Studio.
2. Create a free draft, confirm it is selected, leave the position blank, and save a lesson. Submit the course for review. The lesson form should be hidden while review is pending.
3. Publish the course through the administrator API using `PATCH /api/admin/courses/{course}` with `status` set to `published`. As the instructor, add another lesson. Sign in as a student, enroll in the course from the catalog, and open the new lesson.
4. From `server`, run `php artisan test`. From `client`, run `npm run lint`, `npm run build`, and `node --test tests/*.test.mjs`.

The full Laravel suite passed with 180 tests and 2,302 assertions. It verified the published-course addition, a deleted position, the enrolled student’s lesson read, and the protected write restrictions. Frontend lint, build, and all four Node tests passed.

An isolated Edge run against Laravel and disposable seeded SQLite verified creating a draft with an Arabic title, saving the first lesson without a position, submitting to review, publishing through the admin API, and adding a second lesson after publication. A student enrolled through the catalog and opened both lessons, including the original URL after the second lesson reused its title.
