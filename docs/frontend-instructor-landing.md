# Instructor landing page

The original nested router used `path: "enrolled-students"` and `index: true` on the same child, leaving the bare instructor parent without an index match. In `client/src/app/router.jsx`, a separate index and a named child now reuse the same Enrolled Students element, loader, and loading fallback. This supersedes the earlier 404 fallback for the bare instructor URL.

With `npm run dev` running in `client`, Edge rendered Enrolled Students at `/instructor` and `/instructor/enrolled-students`, with and without trailing slashes. The browser stayed on each original URL. `/instructor/course-performance` and the 404 at `/instructor/unknown` also worked. ESLint and the production build passed.
