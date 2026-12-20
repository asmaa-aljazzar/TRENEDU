# Vite dependency recovery

The Desktop checkout's `client/node_modules` was missing `react-aria-components`, which the shared dropdown imports. The client manifest already declared the dependency and the lockfile pinned version 1.23.0. Running `npm install --prefer-offline --no-audit --no-fund` inside `client` restored the local install. The manifest, lockfile, and frontend source needed no edits.

`npm ls react-aria-components --depth=0` showed version 1.23.0. The production build passed with a warning about chunk size. On a fresh Vite start with forced dependency optimization, requesting `/src/components/shared/Dropdown.jsx` returned HTTP 200 and the transformed import pointed to Vite's pre-bundled package.

If the same error appears after pulling changes, run `npm install` in `client` and restart Vite. The dependency recovery has no open work.
