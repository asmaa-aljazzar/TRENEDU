# Course Player resource downloads

[LessonResourceDownload.jsx](../client/src/pages/student/lesson/LessonResourceDownload.jsx) downloads direct file links and reports the result through the shared toast queue. [LessonResources.jsx](../client/src/pages/student/lesson/LessonResources.jsx) keeps the resource link beside the download button. An external file host must allow the frontend to fetch its file.

Lint and the production build passed, with the existing bundle-size warning. Vite returned `200 text/plain` for the temporary `/demo-worksheet.txt` file. The temporary resource on lesson 2 points to that file. The browser downloaded it from the Lesson resources panel, and the author confirmed the download worked.

Lesson 1 still points to the seeded example.com placeholder PDF, which cannot be used to test downloading a real file. The temporary lesson 2 resource and file were removed after testing. See [handoff cleanup](frontend-course-player-lesson-step-12.md).
