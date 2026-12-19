# Course Player page background

[LessonPage.jsx](../client/src/pages/student/lesson/LessonPage.jsx) wraps the lesson states in `.lesson-shell`. [LessonPage.css](../client/src/pages/student/lesson/LessonPage.css) gives the wrapper the Figma ivory background and removes the browser's default body margin only while the lesson shell is present. The lesson content remains centered at a maximum width of 1044px.

Lint and the production build passed. The build still reports a bundle-size warning. At a 1440px browser width, lesson 1's shell spanned from pixel 0 to 1440 with the ivory background and 198px of space on each side of the content.
