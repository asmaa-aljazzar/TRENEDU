# Course checkout after a price change and instructor purchases

[Laravel checkout](../server/app/Services/Order/StartCheckout.php) recovers any existing Stripe session with the original order’s saved parameters and idempotency key. If the order amount or currency is stale, Laravel expires an open session in Stripe before cancelling the old order and reserving a new one at the current price. If Stripe reports that the session already completed, the API returns a conflict while the webhook reconciles the payment. If expiration fails or is uncertain, the original order is retained so the next attempt can check Stripe again. [Stripe session expiration](https://docs.stripe.com/api/checkout/sessions/expire)

[Course details](../client/src/pages/public/CourseEntry.jsx) show the learner purchase action to instructors on courses they do not own. The shared [learner layout](../client/src/layouts/student/StudentLayout.jsx) allows instructor access to course browsing, purchased courses, lesson routes, and payment history. [Checkout](../client/src/pages/Payment.jsx) refreshes the current price and asks the learner to confirm any price change before going to Stripe.

## Run and verify

- Open a paid course as a student or as an instructor who does not own it. Start Checkout and leave the session open. Update the course price in the test environment, then return to Checkout. Confirm the updated amount. Check that the old order is cancelled and that Stripe opens a different session at the new price.
- Sign in as the course owner and confirm that the purchase action is absent. As a different instructor, complete a sandbox purchase and follow the result page to the course lessons and Payment history.
- Run `php artisan test --filter=CourseOrderTest` from `server`. The regression cases cover reuse of the original key, recovery when no Stripe session ID was stored locally, expiration before replacement, and a Stripe session that completes during the expiration attempt.

## Verified

The full Laravel suite passed with 179 tests and 2,293 assertions. A headless Edge fixture verified the instructor purchase action, the second confirmation after a price change, the Stripe destination, own-course exclusion, and instructor access to Payment history. The sandbox payment and Stripe expiration still need a configured sandbox. Stripe SDK calls in the Laravel tests used test doubles.
