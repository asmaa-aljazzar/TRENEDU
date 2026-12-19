# Course Player video and reading

The seeded lesson response contains `youtube_id` and Markdown in `content`. [LessonPage.jsx](../client/src/pages/student/lesson/LessonPage.jsx) uses the video ID to render a YouTube iframe and shows a fallback when the ID is missing. The reading section displays `content` as plain text and preserves paragraph breaks.

The production build and ESLint passed. The browser showed the seeded reading text and the no-video fallback at `/student/courses/1/lessons/1`. The author later reported testing playback with a valid video ID. [Step 5](frontend-course-player-lesson-step-5.md) covers Markdown rendering.
