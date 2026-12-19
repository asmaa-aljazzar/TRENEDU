# Frontend router conflict resolution

The shared router now combines the public, instructor, payment, catalog, and student routes from both sides of the merge. `/courses` and `/courses/:slug` use the current `CatalogEntry` and `CourseEntry` pages; the duplicate `ShowAllCourses` and `CourseDetails` routes cannot own those same URLs. The distinct `/categories` and `/courses/search` pages remain registered with their loaders. Stale imports pointing to the removed `src/api` module now use the shared client in `src/services/api.js`.

Instructor routes share the authenticated `Studio` layout. Both `/instructor` and `/instructor/enrolled-students` render the enrolled-students page; the profile remains available at `/instructor/profile`. The lesson player, student materials, progress, recommendations, course performance, quiz/submission studio, checkout, payment history, and admin transaction routes are also registered.

From `client`, `npm run lint` and `npm run build` both pass. Vite reports a non-blocking warning that the main bundle exceeds 500 kB after minification. Browser-level route flows were not rerun.

No additional route behavior is intentionally removed beyond the duplicate course list and course detail registrations described above.
