# Course Player lesson resources

[useLessonResources.js](../client/src/pages/student/lesson/useLessonResources.js) loads the paginated learner resource list for the current course and lesson. [LessonResources.jsx](../client/src/pages/student/lesson/LessonResources.jsx) renders the list below the reading section, including loading, empty, and error states.

The Laravel response contains `title` and `file_url`. The component currently uses `resource.url`, which leaves the anchor without a destination. Set its `href` to `resource.file_url`. The demo seed uses placeholder URLs under `example.com`, so test actual access with a resource that has a working URL.

Lint and the production build passed, with a bundle-size warning. The response fields were checked against the Laravel resource. Opening a working resource in the browser is pending.
