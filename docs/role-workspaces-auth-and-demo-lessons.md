# Role workspaces, authentication, and demo lessons

## Changed

- Student, instructor, and admin sign-in now lands at `/student/dashboard`, `/instructor/analytics`, and `/admin/dashboard`. The instructor root redirects to Teaching overview. The public Studio link uses the same entry point.
- Admin and instructor layouts use `client/src/components/shared/WorkspaceSidebar.jsx` for navigation and sign-out. Both render their sidebar only for the matching role. The student navigation now links to Assignments and Progress. Instructors can deliberately enter the learner area through My learning, matching the existing backend policy for courses they do not own.
- The studio sidebar has a light shadow and navigation motion, with reduced-motion support. The admin layout has a skip link.
- `server/database/seeders/DemoDataSeeder.php` assigns public YouTube IDs to the seeded Laravel, React, and MySQL lessons, including existing demo lessons when the seeder runs again. These are third-party example videos, not original course lectures. The lesson player already embeds `youtube_id`.

## Verify

- From `client/`: `npm run lint`, `npm run build`, `node --test tests/payment-session.test.mjs`. All passed on 2026-12-20. Build reported the existing large-chunk warning.
- From `server/`: set a temporary `APP_KEY` in the shell, then run `php artisan test --filter=AuthenticationTest`, `php artisan test --filter='StudentDashboardTest|InstructorDashboardTest|AdminDashboardTest'`, and `php artisan test --filter=DemoDataTest`. All passed: 19 auth tests / 118 assertions, 11 dashboard tests / 193 assertions, and 3 demo data tests / 64 assertions. They emitted environment-related warnings because this checkout lacks local `.env` configuration. `php -l database/seeders/DemoDataSeeder.php` passed.
- For live demo content, configure local Laravel and its database, then run `php artisan db:seed --class=DemoDataSeeder`. Sign in as `student@trenedu.test` with the documented demo password and open My Courses. The free Laravel and completed-order React courses contain the videos. The MySQL course needs an active enrollment before its player is accessible.

## Open work

- This checkout initially had no connected database. The later [live verification](live-role-verification.md) confirmed the seeded lesson and YouTube player in a browser after local database setup. Actual outbound email and playback to completion remain unverified.
- The backend deliberately lets instructors enroll as learners in other instructors' courses. Its dashboard tests assert this. The current UI keeps separate default workspaces and offers an explicit My learning link. Banning instructor learning later would require a product decision and backend policy changes.
- Admin navigation initially exposed Dashboard and Transactions. The subsequent [admin management step](admin-management-routes.md) added Users, Instructor approvals, and Categories.
