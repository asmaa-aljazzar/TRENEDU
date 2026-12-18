# Nested instructor routes

The instructor pages now sit under the `instructor` parent in `client/src/app/router.jsx`. The parent matches `/instructor`, so the global wildcard does not handle that URL. A separate index child renders the existing 404 view for the bare parent. The enrolled students loader stays on its named child route.

Run `npm run dev` from `client` to verify. In Edge, `/instructor`, `/instructor/`, and `/instructor/unknown` showed the 404 view. Both named instructor pages and the home page rendered at their existing URLs. ESLint and the production build passed. The index can become an instructor landing page when one is available.
