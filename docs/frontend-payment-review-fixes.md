# Payment review fixes

Checkout shows one order summary before the payment action on narrow screens. The desktop layout retains billing on the left and the total on the right. History, transactions and assessment tables maintain readable columns and scroll within their panels, with wrapping reserved for long provider references.

Lint and build passed. Shared sign-in, logout reset, live Laravel and Stripe verification, and stale pending-session recovery remain pending.

An initially invalid quote now offers **Refresh quote**. Checkout remains unavailable until the refreshed quote is valid and the learner is eligible.

## Verification

- From `client/`, `npm run lint` and `npm run build` passed after both fixes.
- The isolated `node --test review-tests.mjs` replay passed 21/21. The temporary Chromium harness passed all 18 existing checks and all eight new checks. These covered blocked-by-interception Stripe navigation for a matching pending order, quote recovery without creating an order, internal scrolling and readable headings for three mobile tables, and checkout summary placement at 390px, 768px and 1280px.
- The screenshots and temporary harness are in the external review package. The browser captured the intended Stripe destination and cancelled navigation. These results use test fixtures and leave live API acceptance pending.
