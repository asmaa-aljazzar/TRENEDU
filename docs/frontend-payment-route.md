# Frontend payment route

## Current status

The router currently serves the home route and a wildcard 404 route. The `/payment` route and `Payment.jsx` were present during the walkthrough and are absent from the current workspace. No payment UI or checkout integration is included in this step.

## How to add the route

Add a default-exported component in `client/src/pages/Payment.jsx`. Import it in [router.jsx](../client/src/app/router.jsx) and register it in the root route’s `children` array.

```jsx
{ path: "payment", element: <Payment /> },
```

The child path resolves to `/payment` and renders through the `<Outlet />` in [App.jsx](../client/src/app/App.jsx).

## Review and verification

During review, the build passed and ESLint flagged the earlier `export default Payment = ...` assignment because `Payment` had no declaration. Use `export default function Payment() { ... }` when adding the component.

Once the route is added, run `npm run lint` and `npm run build` from `client/`. Start Vite with `npm run dev` and open `/payment` to confirm the page renders. The route has yet to be verified in a browser.
