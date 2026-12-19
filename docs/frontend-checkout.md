# Course checkout review

[Checkout Page #134](https://trello.com/c/XUSV57ad/134-checkout-page) and [Payment Page #158](https://trello.com/c/QYiFCyyf/158-payment-page-premium-course-purchase) share the review and Stripe handoff at `/courses/:slug/checkout`. Card #158 has a title but no separate acceptance criteria. Confirm the shared scope before closing either card. [Figma checkout](https://www.figma.com/design/v8JuHGpHc18ZUrGHMiyzpZ/TRENEDU?node-id=16-864)

[Payment.jsx](../client/src/pages/Payment.jsx) resolves the slug from the public catalog, reads the authenticated Laravel user and their paginated enrollments, and reuses the [payment slice](frontend-payments-slice.md). Checkout refreshes the catalog price, requires a second confirmation after a change, compares the order amount and currency before redirecting, and accepts the Stripe-hosted Checkout origin. The checkout screen uses the signed-in name and email and collects no card details.

The shared sign-in flow now returns the learner to Checkout. The catalog has no approved thumbnail field. A reused pending order can keep an old amount even after the catalog refresh. The page blocks that redirect and offers a link to Payment history. The API owner needs to define how to replace a stale session. [Checkout route integration](frontend-payment-shared-routes.md)

The [mentor review fixes](frontend-payment-review-fixes.md) put the total before the payment action on narrow screens and make an initially invalid quote recoverable. An isolated browser check intercepted a matching Stripe handoff successfully.

`npm run lint` and `npm run build` passed from `client/`. Node assertions passed for paid, free, invalid, out-of-range and unsupported-currency quotes, order amount and course mismatch, and Stripe redirect URL validation. Browser checks covered sign-in return, paid, free and enrolled states, mobile layout, and the Laravel error when Stripe is unavailable. Hosted redirection still requires a configured sandbox. [Integration report](moutasem-main-integration.md)
