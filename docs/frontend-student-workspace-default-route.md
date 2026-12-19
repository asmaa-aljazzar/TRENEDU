# Default student workspace route

The desktop frontend root route in `client/src/app/router.jsx` now redirects to `/student/dashboard` and replaces the placeholder entry in the browser history.

Verified that Chromium opened `http://localhost:1573/`, navigated to the dashboard, and displayed the Laravel student sign-in form. ESLint passed. Vite was already running on port 1573, which explains why a second dev command hit the Vite process lock.
