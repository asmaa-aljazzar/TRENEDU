# Course Player handoff cleanup

Removed the temporary sign-in form from [LessonPage.jsx](../client/src/pages/student/lesson/LessonPage.jsx). An unauthenticated request now shows **Sign in to view this lesson**. The current router has no regular login route, so the lesson does not link to one yet.

Removed the local lesson 2 download test resource and `client/public/demo-worksheet.txt`. The local demo student and seeded worksheet still exist. The cleanup did not change the seeders or shared Axios configuration.

Lint and build passed, with the existing bundle-size warning. The download was verified before cleanup, and the local database check confirmed that the temporary resource is absent from the active list.
