# Admin management routes

## Changed

- Added `/admin/users` in `client/src/pages/AdminUsers.jsx` for name/email search, role and status filters, pagination, and confirmed suspension or reactivation. Laravel's `/api/admin/users` and `/api/admin/users/{user}/status` remain the authority for access and validation.
- Added `/admin/instructor-approvals` in `client/src/pages/AdminInstructorApprovals.jsx` for status-filtered review, profile details, approval, and rejection with a required reason. It uses `/api/admin/instructor-profiles` and its approval endpoint.
- Added `/admin/categories` in `client/src/pages/AdminCategories.jsx` for paginated listing, create, edit, and confirmed deletion. It uses `/api/admin/categories`. Laravel prevents deleting a category used by a course.
- Registered the routes in `client/src/app/router.jsx` and links in `client/src/layouts/AdminLayout.jsx`. All three pages use the shared request, mutation, pagination, confirmation, and toast components. `client/src/pages/AdminManagement.css` supplies responsive table, card, shadow, and motion styling.
- New functions have short purpose comments above their definitions.

## Verify

- From `client/`, `npm run lint`, `npm run build`, and `node --test tests/payment-session.test.mjs` passed. Vite still reports a bundle over 500 kB.
- From `server/`, `php artisan test --filter='UserManagementTest|InstructorProfileTest|CategoryTest'` passed with a temporary test `APP_KEY`: 15 tests and 243 assertions. The tests emitted environment warnings in this checkout, which lacks a local `.env` key.
- `git diff --check` passed. The server feature tests covered the backing endpoints and their role restrictions. The documented browser verifier could not start because `python` is unavailable and the `py` launcher has no installed Python. A live browser run against a seeded Laravel database was therefore not completed, so the new screens have not yet been checked end to end in a browser.

## Open work

- Admin API features beyond these three areas still have no dedicated UI, including review reports, enrollments, and subscription management. Prioritize those based on the product's admin workflow.
- For a full acceptance pass, check suspension with a second account and approve or reject a pending instructor. Those mutations were covered by backend tests but not submitted in the browser pass.

The local MySQL database was configured and seeded later on 2026-12-20. See [live role verification](live-role-verification.md) for the completed browser checks. Suspension and approval mutations were not submitted in that pass.
