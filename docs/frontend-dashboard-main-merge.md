# Dashboard and main merge

Resolved the conflicts in the desktop checkout while merging main into dania.

- The frontend router keeps the public home page, public routes, instructor routes, and student routes from main. The dashboard and profile are registered at their existing URLs with their own sidebar.
- The legacy student API entry now delegates to the shared client and authentication client in `client/src/services/api.js`. Existing student login, logout, and profile operations use the same URL configuration as the rest of the frontend.
- The project memory retains both branches' handoff links.

Installed the missing frontend dependencies already present in the merged package lock. The frontend build and ESLint passed. Chromium rendered the built home, dashboard, and profile, using simulated unauthenticated API responses for the student routes. The build reports a bundle size warning. No merge commit or push was performed.
