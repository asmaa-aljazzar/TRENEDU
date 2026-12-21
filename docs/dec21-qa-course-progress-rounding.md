# Consistent course progress display

`client/src/pages/student/MyCourses.jsx` now rounds the displayed percentage to the nearest integer, matching the dashboard and Course Progress API. Course completion labels and actions depend on the lesson counts. No stored counts or progress rules changed.

With Lina's existing enrollment in A Creative Identity, local Chrome showed 67% for 2 of 3 lessons in My Courses, the dashboard and Course Progress. The My Courses value also matched at 390 px. The real Laravel progress endpoint returned HTTP 200 and reported two completed lessons, three total and 67%. The browser checks sent no API writes.

The Vite build passed. Full client lint reported the existing Fast Refresh error in the unchanged `LessonMetadata.jsx`. Full Laravel tests ran against SQLite in memory with 181 passed and three failed. Two Learning AI failures and the review reporting failure reproduced with the original submission server classes loaded from HEAD, with the same HTTP status differences.
