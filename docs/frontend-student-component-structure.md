# Student component folders

## Changed

- Grouped the lesson list, metadata, completed badge, and study time formatter under `client/src/components/student/CourseLessons/`.
- Moved the shared student loading, verification, and error state into `client/src/components/student/StudentDataState/`.
- Updated imports from public course details, student lessons, dashboard, profile, and student layout. No routes or behavior were intentionally changed.

## Run and verify

From `client/`, run `npm run lint`, `npm run build`, and `node --test tests/payment-session.test.mjs`. With Laravel running, open a public course curriculum, a student lesson, and the student dashboard.

## Verified

Lint, production build, and both payment session tests passed after the moves. A source search found no imports using the old paths. The API was unavailable, so the authenticated screens were not checked live for this organization step.

## Open work

The remaining global stylesheet conversion and authenticated visual checks are recorded in [the Tailwind migration note](frontend-tailwind-migration.md).
