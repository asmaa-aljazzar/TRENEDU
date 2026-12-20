# Frontend Tailwind migration

## Changed

- Installed `tailwindcss` and `@tailwindcss/vite`, enabled the Vite plugin, and loaded Tailwind theme and utilities from `client/src/styles/index.css`. The existing global foundation remains active during migration.
- Replaced the 31 original component and page stylesheets with Tailwind utility classes or nearby JavaScript class maps. This includes authentication, public pages, student dashboard and lessons, instructor pages, admin management, and shared controls. Two original global stylesheets remain: `client/src/styles/index.css` and `client/src/styles/foundations.css`.
- Added `client/src/pages/student/dashboardStyles.js` to keep the dashboard, profile, and learner navigation utility groups readable and shared.
- Kept the cream, ink, and wine palette and updated `client/README.md` to describe the current convention.

Relevant files include `client/package.json`, `client/vite.config.js`, `client/src/styles/index.css`, and the JSX files next to the removed stylesheets. Routes did not change. The related student component folder move is recorded in [student component structure](frontend-student-component-structure.md).

## Run and verify

From `client/`, run `npm ci`, `npm run lint`, `npm run build`, and `node --test tests/payment-session.test.mjs`. With Laravel running, use `npm run dev` to inspect authentication and public pages, then student, instructor, and admin routes at desktop and mobile widths.

## Verified

`npm run lint`, `npm run build`, both payment session tests, and `git diff --check` passed after the page conversions and folder move. The build retained its large JavaScript chunk warning. Earlier browser checks showed registration, login, categories error state, landing page, and mobile catalog navigation; the password eye control toggled correctly. Laravel was unavailable during those checks, so loaded role pages were not visually verified after this migration.

## Open work

The two global stylesheets still include legacy shared component selectors, including buttons, cards, hero layouts, and studio navigation. They need a separate conversion before the frontend is Tailwind-only. Authenticated visual and interaction checks across all three roles also need a running Laravel API.
