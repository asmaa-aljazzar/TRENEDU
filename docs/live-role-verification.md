# Live role and lesson verification

On 2026-12-20, the React app at `http://localhost:5173` and Laravel at `http://localhost:8000` were checked in a browser. A disposable SQLite database was used first for UI actions. After the user configured a new MySQL database, that database was migrated and seeded, Laravel was restarted against it, and the role paths were checked again.

## Observed flows

- Forgot password displayed the shared recovery form. A reset request for a local demo account returned the generic success message. Mail was directed to a local log during the disposable database check; actual outbound delivery and completing a reset through an emailed link were not checked.
- Student sign-in reached `/student/dashboard`. My Courses listed the seeded Laravel and React enrollments. The Laravel course linked to its named lesson route. The lesson page loaded a YouTube embed with a visible play control and the expected video title, along with reading material, curriculum, resources, and assessment. Student sign-out returned to `/login`.
- Instructor sign-in reached `/instructor/analytics`. The shared sidebar showed instructor routes and My learning. My learning opened the learner area; the header identified the account as Instructor and its menu included Back to Studio. An instructor visiting `/admin/users` saw an access-required page instead of admin data.
- Admin sign-in reached `/admin/dashboard` and, after a requested protected route, returned to `/admin/categories`. The admin sidebar reached Users, Instructor approvals, and Categories. Users loaded ten demo accounts; name search returned the expected row, and the current admin row showed Current account instead of a self-suspend control. Instructor approvals loaded the pending profile and rejection reason field. Categories loaded the seed categories. On disposable SQLite, a temporary category was created, edited, and deleted through the confirmation dialog; the UI showed successful results and the row disappeared.

## Changes from these checks

- `client/src/components/student/StudentDashboard/StudentNavbar.jsx` and `client/src/layouts/student/StudentLayout.jsx` now show the instructor role and profile link in learner mode, plus Back to Studio.
- `client/src/pages/public/Login.jsx` preserves an instructor's return path into the learner area.
- `client/src/layouts/AdminLayout.jsx` supplies the current account to its children and a route back to the signed-in role on access denial. `client/src/pages/AdminUsers.jsx` hides the self-suspend action.

`npm run lint`, `npm run build`, and `git diff --check` passed after the changes. Build still reports the large JavaScript chunk warning. Earlier backend authentication, dashboard, category, user-management, instructor-profile, and demo-data suites passed with a temporary test key. The new UI was not subjected to a full automated cross-browser or email-delivery test. The YouTube player loaded in-browser, but playback to completion was not checked.
