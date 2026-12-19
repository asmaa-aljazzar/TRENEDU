# Named student lesson URLs

The student lesson router uses the stored course slug and a lesson title slug. For example, `/student/courses/1/lessons/1` opens `/student/courses/demo-laravel-api-foundations/lessons/build-your-first-route`. Numeric lesson and assessment links resolve through the learner’s enrolled courses and are replaced with the named URL. API requests still use the existing IDs. Assessment URLs retain the task ID.

`studentLessonPaths.js` builds the lesson links for course details, progress, Continue Learning, and the curriculum. If two lesson titles produce the same slug in a course, the links add a numeric suffix to distinguish those lessons. A lesson title change can change its named URL. Numeric links are still supported. The route loader reads the authorized course and lesson lists, and the selected lesson is subsequently fetched through the existing detail endpoint.

Browser verification covered the numeric lesson redirect, named curriculum navigation, the named assignment form, an old numeric assignment link, and the Back to lesson action. Frontend lint, the production build, and `git diff --check` passed.
