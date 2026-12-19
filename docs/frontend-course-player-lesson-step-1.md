# Course Player lesson integration

[LessonPage.jsx](../client/src/pages/student/lesson/LessonPage.jsx) reads the course and lesson IDs from the student route and requests `GET /api/student/courses/{course}/lessons/{lesson}`. It shows loading and error states. The temporary sign-in form used for verification was removed during [handoff cleanup](frontend-course-player-lesson-step-12.md).

The local frontend environment and [example environment file](../client/.env.example) both use `http://localhost:8000/api`. Axios URL generation was verified locally. With that base, the lesson request receives a duplicated `/api` prefix, and the sign-in requests also receive an unwanted prefix. Use `http://localhost:8000` as the base in both files and restart Vite.

Both frontend environment files now use `http://localhost:8000`. The author shared a browser screenshot showing **Build your first route** at the seeded lesson URL. [Step 2](frontend-course-player-lesson-step-2.md) covers video and reading.
