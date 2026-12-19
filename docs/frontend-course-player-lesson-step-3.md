# Course Player curriculum

[useCourseCurriculum.js](../client/src/pages/student/lesson/useCourseCurriculum.js) reads Laravel's paginated student lesson list for the route's course ID. [CourseCurriculum.jsx](../client/src/pages/student/lesson/CourseCurriculum.jsx) renders lesson links and marks the current one with `aria-current="page"`. [LessonPage.jsx](../client/src/pages/student/lesson/LessonPage.jsx) connects the hook and component.

Lint and the production build passed. In the browser, course 1 showed both seeded lessons. Clicking each link loaded its title and URL, and lesson 2's link was marked as the current page. The seeded course fits in one API page, so fetching multiple pages was reviewed in code and was not exercised in the browser.

Markdown rendering, reading resources and downloads, and lesson completion remain open.
