# Instructor route restoration

Restored the separate index and named Enrolled Students routes in `client/src/app/router.jsx` after the router edit was undone. Both routes share the same element, loader, and loading fallback.

With Vite running on port 5173, Edge confirmed that `/instructor` and `/instructor/enrolled-students` each render Enrolled Students with and without a trailing slash. Course Performance Reports and the unknown-route 404 still render. ESLint and the production build passed.
