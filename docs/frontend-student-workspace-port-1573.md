# Local student workspace on port 1573

The desktop client moved from port 5174 to 1573 at the user's request. The previous desktop Vite process was stopped. From `client`, the command used was `npm run dev -- --host 127.0.0.1 --port 1573 --strictPort`.

The ignored `server/.env` now uses `http://localhost:1573` as the Laravel frontend origin and includes `localhost:1573` in Sanctum's stateful domains. Laravel continues to serve on port 8000.

Verified both [Student Dashboard](http://localhost:1573/student/dashboard) and [Student Profile](http://localhost:1573/student/profile) in Chromium. Both reach Laravel and show the student sign-in form. The separate database connection remains pending.
