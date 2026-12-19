# Shared toast step 1

The frontend declares Sonner in [package.json](../client/package.json). The Redux [store](../client/src/app/store.js) registers a reducer under `ui` and imports it from `client/src/features/ui/uiSlice.js`. That file is absent from the workspace, so the import cannot resolve.

From `client/`, `npm run lint` passed and `npm run build` failed on the missing reducer. Save the slice at the imported path, then rerun the build. The toast bridge has yet to be added, and [main.jsx](../client/src/main.jsx) has yet to mount Sonner’s `Toaster`. Browser behavior has not been verified.
