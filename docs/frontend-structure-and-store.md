# Frontend structure and Redux store

## Changed

- Moved the Redux configuration to `client/src/app/store/index.js` and its three existing slices to `client/src/app/store/slices/`. Updated imports in the app, hooks, pages, and the payment session test.
- Grouped the remaining root page files under `client/src/pages/admin/`, `instructor/`, `student/`, and `public/` to match their routes. Moved their page styles with them and updated relative imports and the router.
- Added a source folder guide to `client/README.md`.

These are file organization changes; the routes and store behavior were not intentionally changed. The proposed Tailwind conversion is not present in this step. Existing CSS and CSS modules remain in use.

## Run and verify

From `client/`, run `npm run lint`, `npm run build`, and `node --test tests/payment-session.test.mjs`. With the backend running, use `npm run dev` to check public checkout, student dashboard and profile, instructor analytics, and admin management pages.

## Verified

`npm run lint`, `npm run build`, and the two payment session tests passed after the page moves. The build reported its existing large chunk warning. A stale import search found no old store or page paths. No live browser route check was completed for this organization step.

## Open work

- The user clarified that the assistant should convert CSS to Tailwind. See [the Tailwind migration note](frontend-tailwind-migration.md) for the work started after this structure step.
- The compatibility module `client/src/api.js` and the domain folders can be consolidated in a later focused change after their callers are reviewed.
