# Course progress loading placement

In `client/src/pages/student/CourseProgress.jsx`, the loading skeleton renders below the Course selector, in the position of the progress results.

To verify on `/student/course-progress`, sign in as a student with multiple enrolled courses and change the selected course. Use network throttling if the response is too fast to see. The selector stays above the skeleton until the new progress results load.

Verified the JSX render order, frontend lint, and production build. The transient loading state was not replayed in a browser for this change.
