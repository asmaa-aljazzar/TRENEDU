# Instructor Premium

Billing offers a single Instructor Premium tier through Stripe test Checkout at USD 9 monthly or USD 90 yearly. Both prices are configured in the local server environment. The existing webhook handles subscription updates. On a local test return, Billing can also confirm a paid test session directly with Stripe using the same subscription synchronization and paid invoice checks.

Premium instructors get 20 AI quiz generations per UTC calendar month. Monthly and annual plans use the same allowance. Failed generation releases its reservation. Manual quiz and assignment authoring is available without Premium. Course Performance offers a CSV export for owned courses with learner progress and assessment grades. The server checks paid access before either operation.

Applied the usage migration and retrieved both prices through the application's Stripe Billing service. PHP syntax and diff checks passed. A browser test payment, paid entitlement activation, and a signed webhook delivery were not exercised in this change.

To verify, sign in as an approved instructor, select a plan in Billing, complete Stripe test Checkout, and return to Billing. Once Premium is active, generate a quiz and confirm the remaining count decreases by one. Select an owned course in Course Performance and download its CSV. For subscription lifecycle coverage, configure the [existing webhook events](project-memory/step-5-subscriptions.md).
