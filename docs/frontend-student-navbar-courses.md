# Student navbar and Courses

`StudentLayout.jsx` renders `StudentNavbar.jsx` above the student route outlet. The navbar replaces the vertical sidebar with a sticky top header. `StudentDashboard.css` lays links out across the header at wide widths and uses the existing menu toggle at 1100px or below. The account menu opens below its trigger.

Courses points to `/student/browse`. Catalog details and lessons use student routes under the same layout. The public `/courses` route still uses the landing site layout.

To verify with the local frontend and Laravel API running, sign in as an enrolled student. Open Courses from the dashboard, open Laravel API Foundations, then choose Build your first route. Browser verification confirmed the same student navbar through this path and the sticky header on the lesson. At 390px wide, the menu opened, Courses reached the student catalog, and the menu closed. Frontend lint, the production build, and `git diff --check` passed.
