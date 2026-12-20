# TRENEDU frontend

## Run locally

Use Node.js 22.12+ on the 22.x line, or Node.js 24 LTS, with npm.

From the repository root, run these commands in PowerShell.

```powershell
cd client
npm ci
Copy-Item .env.example .env
npm run dev
```

In Bash, use `cp .env.example .env` for the copy step. Open the URL Vite prints, usually `http://localhost:5173`.

The shared [.env.example](.env.example) points to Laravel at `http://localhost:8000`. If your backend uses a different address, update your local `.env`. Use the backend origin as the base URL so the client can reach both `/login` and `/api/*`. Use the same hostname on both ports in local development, such as `localhost`.

The frontend can render without Laravel running. API requests require the backend. Vite exposes `VITE_` variables to the browser, so put only public configuration in those variables.

## Build and lint

From `client/`, run the following commands.

```powershell
npm run lint
npm run build
npm run preview
```

The build output is in `dist/`. Preview serves that build locally.

## Shared configuration

- [main.jsx](src/main.jsx) mounts the Redux provider and React Router.
- [store/index.js](src/app/store/index.js) configures Redux. Add each new slice under [store/slices](src/app/store/slices) and register its reducer in `index.js`.
- [router.jsx](src/app/router.jsx) defines the routes. Add pages that use the shared layout to its `children` array.
- [api.js](src/services/api.js) exports the Axios clients. Use paths such as `/courses` with `api` and web paths such as `/login` with `authApi`.

For Laravel's cookie authentication, use `authApi` to request `GET /sanctum/csrf-cookie` before `POST /login`. The client enables credentials and reads the browser's XSRF cookie to set the request header. See the [backend authentication guide](../docs/project-memory/step-4-authentication.md) for the full flow.

## Source structure

| Folder | Put here |
| --- | --- |
| `src/app` | Router, app shell, and `store/index.js` with `store/slices/*Slice.js` |
| `src/pages/public`, `pages/student`, `pages/instructor`, `pages/admin` | Route components, page Tailwind class maps, and loaders, grouped by audience |
| `src/layouts` | Route layouts and role navigation |
| `src/components/shared` | Reusable UI used across roles; role-only components go in `components/<role>` |
| `src/features/<domain>` | Domain API calls, hooks, and components shared by multiple pages |
| `src/services` | Shared API client and application services |
| `src/styles` | Tailwind entry point, font faces, theme tokens, global elements, and motion rules |

Keep route registration in `src/app/router.jsx`. Import shared UI from `components/shared` instead of copying it into a page. Put page and component styles in Tailwind classes or a nearby JavaScript class map. When adding a Redux state domain, create one slice in `app/store/slices` and register it in `app/store/index.js`. Add a short description above each new function.

Tailwind utilities are configured through `@tailwindcss/vite` and `src/styles/index.css`. Component and page styles use Tailwind. The remaining global stylesheets still define base elements, shared legacy classes, fonts, theme variables, and keyframes. Keep the shared cream, ink, and wine theme as the global styles are migrated.
