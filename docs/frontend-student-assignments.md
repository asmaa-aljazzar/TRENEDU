# Student Assignments

`/student/assignments` lists assignments from the learner’s accessible courses. `?course=<id>` limits the list to one course. The dashboard’s View assignments link opens the full list, and the Assignments link on enrolled course details opens the filtered list. Each assignment opens the existing submission form, with a return link that preserves the list filters and page.

`LearnerAssignmentController` serves `GET /api/student/assignments` through the authenticated, active, verified student route group. It scopes the paginated list to the current learner’s content-eligible enrollments and published courses with live lessons and tasks. Due dates sort ascending, with undated assignments last. Quizzes are excluded. The existing assessment route handles submission.

With Vite and Laravel running, sign in as a seeded student, select View assignments on the dashboard, and open an assignment. Repeat from an enrolled course’s Assignments link and use View all assignments to clear the filter.

Browser verification covered both entry points, the seeded course filter, opening the existing assignment submission form, and returning to the list. No browser submission was saved. The SQLite dashboard and submission suites passed 12 tests and 130 assertions, including pagination, scoping, quiz exclusion, and submission coverage. Frontend lint and build passed.
