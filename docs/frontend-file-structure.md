# Frontend file structure

Each route renders a page module under `client/src/pages/public` or `client/src/pages/instructor`. Public and instructor layouts live in `layouts`. The root outlet, router, and Redux store live in `app`.

Shared UI lives in `components/shared`. Course cards, instructor directory state, assessment forms, and submission route helpers live in their respective `features` folders. Axios setup and request utilities live in `services/api.js`, and React request hooks live in `hooks/useApi.js`. The entry point loads the global stylesheet from `styles/index.css`.

Run `npm run lint` and `npm run build` from `client`. Both passed after the move. The route table and global stylesheet were checked against the previous revision. Browser and Laravel integration flows were not rerun for this change.
