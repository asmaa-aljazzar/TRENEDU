# Course Player link styling

[LessonResources.jsx](../client/src/pages/student/lesson/LessonResources.jsx) displays each resource link in a bordered row using the lesson's burgundy accent. A visible arrow and the accessible link name indicate that the resource opens in a new tab. [LessonPage.css](../client/src/pages/student/lesson/LessonPage.css) gives links in the Markdown reading section the same accent.

Lint and build passed, with the existing bundle-size warning. The browser confirmed the seeded worksheet link had the burgundy text, a 44px minimum height, and the new-tab marker. The seeded worksheet still points to a placeholder URL. This step did not verify a download.
