# Instructor Course Performance Reports

## Step 1. Add the page and route

The first Sondos task on **By Developer** opens at `/instructor/course-performance`. The route is registered in `client/src/app/router.jsx`. The page in `client/src/pages/instructor/CoursePerformance.jsx` manages the session and fetches the data. The component in `client/src/components/instructor/CoursePerformance/CoursePerformanceReport.jsx` displays it, with styles in `client/src/pages/instructor/CoursePerformance.css`.

The page uses the shared Axios client. Guests can sign in with the existing Laravel Sanctum session flow. The report reads `GET /api/instructor/dashboard`. It displays per-course enrollment counts for up to 50 courses, with the full course count shown separately. The API returns earnings across the instructor's courses, grouped by currency. The course enrollment column includes all enrollment statuses, as returned by Laravel.

## Step 2. Run locally

1. Start the existing Laravel API on `http://localhost:8000` with the project's demo seed data. Use a disposable local database for a fresh seed. This branch's Composer lock requires PHP 8.4.1 or later.
2. In `client`, set `VITE_API_BASE_URL=http://localhost:8000/api` in the ignored `.env` and run `npm.cmd run dev`. Use `localhost` consistently for the frontend and API. Laravel must allow `http://localhost:5173` as the frontend origin and `localhost:5173` as a Sanctum stateful domain.
3. Open [the report](http://localhost:5173/instructor/course-performance). All accounts below use the local demo password `DemoAccess2026!`.
4. From `client`, run `npm.cmd run lint` and `npm.cmd run build` before committing.

## Step 3. Manual test cases

| Case | Steps | Expected result |
| --- | --- | --- |
| Guest | Open the report in a private window. | Dashboard returns 401 and the sign-in form appears. |
| Invalid credentials | Submit `instructor@trenedu.test` with an incorrect password. | A credential message appears and the form stays visible. |
| Main demo instructor | Sign in as `instructor@trenedu.test`. | Dashboard returns 200. The fresh seed displays five course rows, two published courses, two active enrollments, two completed enrollments, one submission awaiting grading, and USD 51.20 in instructor earnings across two paid orders. |
| Course counts and ownership | Compare table rows and counts against `data.courses` in the dashboard response. Sign out and sign in as `instructor.sandbox@trenedu.test`. | Counts match Laravel. The sandbox account sees Practical MySQL for Laravel and Production API Observability, with no rows from the first instructor and no recorded earnings. |
| Role restrictions | Sign in separately as `student@trenedu.test` and `instructor.pending@trenedu.test`. | The dashboard returns 403 and the page hides report data. |
| Session | Refresh while signed in as an approved instructor, then sign out and refresh again. | The first refresh loads the report again. After sign-out, the sign-in form appears. |
| Connection failure | Block the dashboard request in browser DevTools and reload. Remove the block and select **Try again**. | The page reports the failed load, then recovers once the API is reachable. |
| Mobile | Try the report at a viewport width of around 390 pixels. | The page fits the viewport and wider tables can scroll within their section. |

## Verification

The Laravel migrations and existing seeders ran on a disposable SQLite database in an isolated copy of the backend. Browser checks used Edge at a 390-pixel viewport with real HTTP requests to Laravel for seeded data and session flows. The repository's backend files and database were untouched.
ESLint, the Vite production build, and the browser smoke checks passed. The browser covered guest and invalid-credential responses, seeded totals, course ownership, empty earnings, role restrictions, session refresh and sign-out, mobile width, and request failure with retry.
