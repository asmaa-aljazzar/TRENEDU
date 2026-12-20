# Instructor Stripe Billing and Payouts

Instructor Studio now links to Billing at `/instructor/billing` and Payouts at `/instructor/payouts`. Both pages use the existing authenticated Laravel API. Stripe collects payment details and onboarding information on its hosted pages.

- [Billing](../client/src/pages/instructor/InstructorBilling.jsx) reads the instructor’s latest subscription and available Premium plans. It starts or resumes Checkout and opens the Stripe Customer Portal. After returning from Checkout, the page shows Premium access from Laravel and offers a status check while payment confirmation is pending. The [subscription resource](../server/app/Http/Resources/Subscription/SubscriptionResource.php) exposes two booleans for resuming Checkout and showing the portal action.
- [Payouts](../client/src/pages/instructor/InstructorPayouts.jsx) reads the Connect account and paginated settlements. The return page checks readiness through Laravel. The refresh page lets the instructor request a new onboarding link using an authenticated POST. The table displays recorded earnings, amounts transferred to the connected Stripe balance, and reversals.
- [Stripe redirect handling](../client/src/features/payments/useStripeRedirect.js) initializes CSRF protection, validates the expected Stripe origin, and cancels work on navigation or account changes.

## Run and verify

Start Laravel from `server` with `php artisan serve --host=localhost --port=8000` and Vite from `client` with `npm run dev`. Sign in as an approved instructor, then open Billing and Payouts from Instructor Studio.

- For Billing, choose a Premium plan, complete Checkout, and check that Premium becomes active after the webhook. Open the Customer Portal and verify the return to Billing. The [sandbox billing setup](project-memory/step-5-subscriptions.md) lists the recurring prices, portal configuration, and webhook events.
- For Payouts, start onboarding, try an expired link, request a fresh link, and return to Payouts. Verify the account readiness in Laravel and the settlement after a sandbox course purchase. The [Connect setup](project-memory/recommendations-and-settlements.md) lists the required configuration, webhook events, and scheduler command. [Stripe-hosted onboarding](https://docs.stripe.com/connect/hosted-onboarding)

## Verified

The full Laravel suite passed with 179 tests and 2,293 assertions. Frontend lint, build, and all four Node tests passed. Headless Edge with local API fixtures verified the Premium Checkout and portal destinations, the pending-to-active billing display, the new Connect link from the refresh page, readiness on return, settlement pagination, and the instructor role guard. The harness intercepted the hosted Stripe navigations.

A fresh Stripe sandbox run remains open. This checkout has no Stripe key, webhook signing secret, or Premium Price IDs, and Connect is disabled.
