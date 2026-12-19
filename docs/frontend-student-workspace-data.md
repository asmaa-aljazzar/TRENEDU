# Student workspace data

The profile and dashboard use the signed-in account from `GET /api/user` and the dashboard reads `GET /api/student/dashboard`. Both pages show the existing Laravel session sign-in flow if the API returns 401. The profile still saves through `PATCH /api/student/profile`. The client gets a Sanctum CSRF cookie before login and before profile updates.

The dashboard API now returns aggregate lesson and course progress, assignment counts for the learner's accessible courses, seven daily completion counts in UTC, and the next unsubmitted quiz due within the dashboard window. The chart displays completed lessons because the database tracks lesson completions. The schedule displays upcoming assignment and quiz deadlines. The course list uses actual enrollments, and View lessons reads that enrolled course's lessons from Laravel.

## Local configuration

This checkout had Vite on port 5173, no reachable API on port 8000, and only the Laravel environment template. Use a local `server/.env` that points to the existing TRENEDU database. Run Laravel on the configured API origin with an active, verified student account. The frontend development default is `http://localhost:8000/api`; the client example provides `VITE_API_BASE_URL` if the API runs elsewhere. Keep the Laravel `FRONTEND_URL` and Sanctum stateful domain aligned with the frontend origin. Current Composer dependencies require PHP 8.4.1 or newer.

## Verification

- The frontend production build and ESLint passed.
- PHP 8.4.29 passed 26 authentication, profile, and dashboard tests with 189 assertions on isolated SQLite.
- Chromium exercised the sign-in form against Laravel on a separate origin, then verified profile save and reload, database course progress, task deadlines, lesson list, and mobile width.
- The test database was isolated. No real student records were written during verification.
