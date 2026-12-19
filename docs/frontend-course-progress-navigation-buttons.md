# Course progress navigation buttons

On `/student/course-progress`, My Courses, Course recommendations, the unavailable-course return link, and each lesson title use the shared secondary button style. React Router links retain their existing destinations and link behavior. The top shortcuts wrap on narrow screens.

The change is in `CourseProgress.jsx`, `ProgressOverview.jsx`, and `StudentLayout.css`.

Run the frontend with `npm run dev --prefix client` and open `/student/course-progress` as an enrolled student to inspect the shortcuts and open a lesson. An unavailable course shows the styled return link.

Verified the destinations in source, frontend lint, and the production build. The updated styling was not visually checked in a browser.
