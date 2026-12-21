# Async action hook rename

Renamed the custom hook `useMutation` to `useAsyncAction` in `client/src/hooks/useApi.js` and all 18 importing client files. The hook still exposes `run`, `pending`, and `error`; it still dispatches an optional success toast. The user's explanatory comments and ordering of `useAsyncAction` before `useResource` in `useApi.js` were retained. No request behavior or route changed.

Relevant consumers include `client/src/components/shared/WorkspaceSidebar.jsx` for logout, `client/src/pages/public/Login.jsx`, `client/src/features/payments/useStripeRedirect.js`, and course, assessment, instructor, and admin forms. To verify, run `npm run lint`, `npm run build`, and `node --test tests/payment-session.test.mjs` from `client`.

Actually verified: no `useMutation` references remain under `client/src`; lint, build, and both payment session tests passed. The build retains its existing large-chunk warning. The unrelated unstaged deletion of `client/src/assets/.gitkeep` was left untouched.
