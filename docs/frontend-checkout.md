# Course checkout review

[Checkout Page #134](https://trello.com/c/XUSV57ad/134-checkout-page) and [Payment Page #158](https://trello.com/c/QYiFCyyf/158-payment-page-premium-course-purchase) share the review and Stripe handoff at `/courses/:slug/checkout`. Card #158 has a title but no separate acceptance criteria. Confirm the shared scope before closing either card. [Figma checkout](https://www.figma.com/design/v8JuHGpHc18ZUrGHMiyzpZ/TRENEDU?node-id=16-864)

[Payment.jsx](../client/src/pages/Payment.jsx) resolves the slug from the public catalog, reads the authenticated Laravel user and their paginated enrollments, and reuses the [payment slice](frontend-payments-slice.md). Checkout refreshes the catalog price, requires a second confirmation after a change, compares the order amount and currency before redirecting, and accepts the Stripe-hosted Checkout origin. The checkout screen uses the signed-in name and email and collects no card details.

The catalog and course-player links depend on the team's course routes, and the team sign-in flow must return the learner to checkout. The catalog has no approved thumbnail field. A reused pending order can keep an old amount even after the catalog refresh. The page blocks that redirect. The API owner needs to define how to replace a stale session. Configure the Laravel origin in the ignored local Vite environment as described in the [payment handoff](frontend-payments-slice.md).

The [mentor review fixes](frontend-payment-review-fixes.md) put the total before the payment action on narrow screens and make an initially invalid quote recoverable. An isolated browser check intercepted a matching Stripe handoff successfully.

`npm run lint` and `npm run build` passed from `client/`. Node assertions passed for paid, free, invalid, out-of-range and unsupported-currency quotes, order amount and course mismatch, and Stripe redirect URL validation. Test the complete course-to-checkout path with the shared sign-in and catalog routes after integration. Verify enrollment states, price changes, mobile layout, and the redirect using Laravel and Stripe sandbox data.
