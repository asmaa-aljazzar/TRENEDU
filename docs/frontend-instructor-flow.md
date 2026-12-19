# Instructor workspace and reporting

- [The instructor workspace](../client/src/layouts/Studio.jsx) links to Teaching overview, Enrolled students, Course performance, Instructor profile, Quiz Studio, and Project feedback. These pages now use the workspace sign-in and logout. Signing in from a protected report returns the instructor to that report and preserves the course selection.
- [Teaching overview](../client/src/pages/InstructorAnalytics.jsx) now uses API paths relative to the shared Axios base URL. The previous paths duplicated the `/api` prefix and returned 404. The overview loads owned courses, learner progress, assessment attempts, and course ratings. Its grading link opens the pending queue.
- Teaching overview and the enrolled-student roster link to each other with the selected course. [Course performance](../client/src/pages/instructor/CoursePerformance.jsx) shows course totals and recorded earnings and links to both views.

With Vite and Laravel running against a seeded local database, open `/instructor/analytics?course=1` while signed out and sign in with the approved demo instructor. Select a learner, lesson, and assessment. Switch courses, follow the roster link, filter the enrollment status, and return to analytics. The same course should remain selected.

Browser verification used a disposable seeded database. The report showed learner progress, a quiz grade, course ratings, and recorded earnings. A course owned by another instructor did not display report data. A student was denied access. A pending instructor could reach their profile and saw the approval requirement on Teaching overview.

In Quiz Studio, an approved instructor saved a manual quiz on a draft course. They also published an 88% grade from the pending queue. The grade persisted after reload, appeared in analytics, and the submission left the pending queue. Workspace logout worked. Frontend lint and build passed with the existing bundle-size warning. Live AI generation and grading suggestions were outside this browser check.
