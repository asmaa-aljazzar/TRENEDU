# Instructor Enrolled Students

This is Sondos's second task on the workbook's **By Developer** sheet. Open `/instructor/enrolled-students` directly or select **View enrolled students** from Course Performance Reports after signing in.

The route is in `client/src/app/router.jsx`. The page, route loader, and styles are in `client/src/pages/instructor/`. The table is in `client/src/components/instructor/EnrolledStudents/EnrollmentTable.jsx`. Comments flag where to replace the local navigation, feedback, filters, pagination, and table with the team's shared components.

The loader reads courses from `GET /api/instructor/courses` and the selected roster from `GET /api/instructor/courses/{course}/enrollments`. Course selection, enrollment status, and pagination are stored in the URL. The roster API returns student IDs and enrollment dates and status. Student names and emails would require additional API support.

## Manual test cases

Run the frontend with `npm.cmd run dev` from `client`, with the existing seeded Laravel API available on `localhost:8000`.

| Case | Expected result |
| --- | --- |
| Open the roster signed out | The page links to the existing sign-in form. |
| Sign in as the main demo instructor and select **Laravel API Foundations** | Two enrollments appear. |
| Filter by **Completed**, then refresh | One completed enrollment remains visible and the filter is preserved. |
| Filter that course by **Revoked** | The empty state appears. |
| Clear the filter and switch to **React and Sanctum Integration** | One active enrollment appears. |
| Open a course owned by the other demo instructor using its ID in the URL | Laravel denies access and the page displays an access message. |
| Open an unknown course ID | The page shows a missing-course message and a link to reset the selection. |
| Block the course request, then restore it and select **Try again** | The error clears and course selection reappears. |

See the [Course Performance Reports handoff](frontend-instructor-course-performance.md) for the local demo credentials and API origin settings.

## Verification

ESLint, the production build, and git diff --check passed. Edge passed the cases above against the existing isolated Laravel and SQLite demo instance. The roster also fit at 390 pixels. The seed has fewer than 15 enrollments per course, so multiple roster pages were not exercised.
