# Instructor reporting

[Instructor Analytics #15](https://trello.com/c/7NuZRFCz/15-instructor-analytics) and [Instructor Dashboard #163](https://trello.com/c/IXd3Jhkf/163-instructor-dashboard-student-performance-course-ratings) share `/instructor/analytics`. The [Figma teaching overview](https://www.figma.com/design/v8JuHGpHc18ZUrGHMiyzpZ/TRENEDU?node-id=16-9958) guides the summary and reporting panels. Card #163 has no independent description or checklist in the recorded requirements. The route now runs inside the instructor Studio. [Studio integration](frontend-instructor-reporting-integration.md)

The page uses the Laravel dashboard totals and the complete paginated owned-course list. Course selection is restricted to that list before making scoped report requests. The roster uses server enrollment totals. Each learner's lesson completion comes from the enrollment progress summary. The assessment view displays individual grades and pass outcomes by lesson and task, and ratings come from the published course reviews. The page displays learner IDs where Laravel returns no names.

Course completion averages, average or best quiz scores, rating averages, and learning-outcome summaries require metric definitions from the API owner. In particular, the team needs to decide how to count revoked enrollments and repeated or ungraded attempts. The page shows source records and server totals while those decisions are pending.

Lint and build passed from `client/`. The isolated Axios-adapter checks verify paginated course selection and role denial. Browser checks verified Studio navigation, course switching, foreign-course denial, learner progress, assessment attempts, and published ratings against Laravel. [Integration report](moutasem-main-integration.md)
