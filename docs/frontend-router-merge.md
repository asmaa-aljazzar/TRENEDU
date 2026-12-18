# Frontend router merge

The `omar` pages use the shared `createBrowserRouter` configuration in [router.jsx](../client/src/app/router.jsx). The root app renders an outlet. [main.jsx](../client/src/main.jsx) mounts the router and Redux provider, and the shared [store.js](../client/src/app/store.js) registers the instructors reducer.

The merge retains the public and instructor route URLs and the styles used by the Omar screens. [api.js](../client/src/services/api.js) uses `VITE_API_BASE_URL` for API requests and derives the Laravel web base for login, logout, and Sanctum CSRF requests.

Run `npm run dev` from `client` with Laravel available at the configured API URL. Check `/`, `/instructors`, and `/instructor/quizzes`. The quiz route requires an instructor session.

`npm run lint` and `npm run build` passed after resolving the conflicts. Browser and Laravel integration flows were not rerun for this merge.
