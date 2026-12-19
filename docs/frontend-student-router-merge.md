# Student lesson router merge

The merged [router](../client/src/app/router.jsx) preserves the public layout and instructor workspace. The Course Player stays at `/student/courses/:courseId/lessons/:lessonId` under the root outlet. The reviewed remote-tracking branches did not contain a shared student layout. The instructor workspace checks for the instructor role, so the student lesson route remains outside that workspace.

The lesson, curriculum, progress, and resource requests use the shared [Axios client](../client/src/services/api.js). It accepts the Laravel origin or an API base ending in `/api` and keeps the login base separate. A signed-out lesson page links to the shared login and passes the lesson URL as the return destination.

Lint and production build passed. The build reports the existing bundle-size warning. The authenticated route and shared login return flow were not retested in the browser after the merge.
