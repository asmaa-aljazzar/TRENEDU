# Course Player Markdown reading

[LessonReading.jsx](../client/src/pages/student/lesson/LessonReading.jsx) renders `lesson.content` with `react-markdown` and skips raw HTML. The browser showed the lesson 2 reading title as a heading and the body as a paragraph.

Lint and the local production build passed. The build emitted a chunk-size warning. The frontend manifest and lockfile now include `react-markdown` 10.1.0, and it resolves from `client/node_modules`. See [frontend packages](frontend-packages.md).
