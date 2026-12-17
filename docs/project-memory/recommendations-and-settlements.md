# Course recommendations and instructor settlements

## Personalized course recommendations

`GET /api/student/recommendations?limit=10` uses the caller's Sanctum session and learner eligibility. It accepts `limit` from 1 to 30 and returns the public catalog resource collection under `data`. The response is private and non-cacheable. The caller cannot supply another learner ID.

Candidates are published courses by active, non-deleted instructors. The API excludes the caller's own courses and courses with any enrollment record for the caller, including revoked access. It ranks matches to categories from active or completed enrollments first, then language preference from the profile locale and enrollment history, followed by active/completed enrollment count, publication date, and ID. New learners receive the same locale and popularity fallback. Ranking uses local data and requires no external AI key.

## Stripe Connect setup

From `server`, run `rtk proxy php artisan migrate`. The migrations add `instructor_stripe_accounts` and `instructor_settlements`. Connect is disabled by default. For a configured Stripe sandbox, set `STRIPE_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_CONNECT_COUNTRY` to the supported two-letter country for the connected accounts, and `STRIPE_CONNECT_ENABLED=true`. Confirm platform and connected account regional compatibility in Stripe before deployment. The platform collects course payments, pays Stripe fees, and bears negative balance responsibility. Instructors use Stripe's Express dashboard and hosted onboarding. Bank deposits follow the connected account's Stripe payout settings. [Separate charges and transfers](https://docs.stripe.com/connect/separate-charges-and-transfers) · [Account controller settings](https://docs.stripe.com/connect/migrate-to-controller-properties)

Point the existing platform webhook at `/api/stripe/webhook`. Keep the existing course Checkout and refund subscriptions, and add `charge.dispute.created`, `charge.dispute.updated`, and `charge.dispute.closed`. Run Laravel's scheduler in the deployment with `php artisan schedule:run` invoked every minute. It runs `settlements:run` every five minutes and prevents overlapping scheduled runs. To verify a due settlement on demand, run `rtk proxy php artisan settlements:run`. The hold period defaults to 24 hours and is configurable with `STRIPE_SETTLEMENT_HOLD_HOURS`.

## Settlement APIs

These endpoints use the existing Sanctum session, with CSRF headers for the onboarding POST. Both account endpoints and the instructor settlement list require an active approved instructor. Responses are private. The admin settlement list requires an active admin.

| Request | Response |
| --- | --- |
| `GET /api/instructor/payout-account` | `200` with `data.enabled`, `data.connected`, and `data.ready` |
| `POST /api/instructor/payout-account/onboarding` | `200` with a Stripe-hosted URL in `data.url`. The request needs no body. |
| `GET /api/instructor/settlements?per_page=15` | `200` with the caller's paginated settlements |
| `GET /api/admin/settlements?per_page=15` | `200` with platform settlements and each record's Stripe transfer ID, if assigned |

React should redirect the authenticated instructor to the one-time URL returned by `POST`. Configure a page at `/instructor/payouts` under `FRONTEND_URL`. On `?onboarding=refresh`, the page should submit the authenticated onboarding POST to obtain a fresh link. On `?onboarding=return`, read account status from the API. Readiness comes from Stripe's active transfers capability and enabled payouts. Redirect parameters alone cannot establish readiness. [Hosted onboarding](https://docs.stripe.com/connect/hosted-onboarding)

## Settlement processing

- New card Checkout sessions opened with Connect enabled carry a dedicated transfer group and settlement marker. A successful signed payment webhook records one settlement per order in the same transaction as payment and enrollment fulfillment. Historical orders and previously started sessions are excluded from automatic settlement.
- After the hold, the worker checks the captured charge, payout account readiness, eligibility, refunds, and disputes. It transfers the eligible share directly to the connected Stripe balance using the charge as the source. The transfer amount, charge, recipient, and first attempt time are saved before the first transfer request. Stripe receives a stable idempotency key, and retries look up the transfer group before creating any transfer. Ambiguity near Stripe's idempotency retention limit surfaces as `action_required` instead of attempting another payment. [Stripe idempotent requests](https://docs.stripe.com/api/idempotent_requests)
- A confirmed partial refund reduces the eligible share proportionally. The worker reverses the difference if funds were already transferred. A full refund or lost dispute targets zero instructor earnings for that order. An unresolved dispute pauses release and the worker checks again. Stripe API errors schedule a retry and set `reason` to `stripe_retry`. In an ambiguous or mismatched state, reconcile against the Stripe transfer group before taking manual action. [Stripe transfer reversals](https://docs.stripe.com/api/transfer_reversals/create)
- Settlement responses expose `status`, `reason`, `recorded_earning`, `currency`, `transferred_minor`, `reversed_minor`, and `release_at`. The existing dashboards still show recorded earnings. Use the settlement list for amounts actually transferred into the Stripe balance.

## Verification

Seven feature tests exercise the HTTP routes, signed Stripe webhook fixtures, and the actual settlement command with Stripe doubles. They cover learner eligibility and personalization, onboarding account reuse, the release hold, duplicate payment delivery, payout readiness, timeout reconciliation, partial and full refunds, disputes, and the instructor/admin settlement scopes. MySQL and SQLite each passed the full suite of 168 tests and 2,186 assertions.

For a Stripe sandbox verification, onboard a test instructor, confirm `data.ready`, and create a new test purchase. Set the hold to `0` for the sandbox or wait for the recorded `release_at`. Run the settlement command and verify the transfer in the platform dashboard and the connected account balance. Deliver a partial refund followed by a full refund and verify that subsequent command runs record the corresponding reversals.

On 2026-12-17 Stripe CLI forwarded the signed events to a local API on disposable MySQL. A $29.00 test-card Checkout completed, the payment webhook granted course access, and a full refund sent through the Stripe API triggered the webhook that revoked access. The local webhook signing secret was written to the untracked `server/.env`. Stripe's current Checkout API required `allowed_payment_method_types`; the course Checkout integration now uses that field. [Stripe Checkout API change](https://docs.stripe.com/changelog/endive/2026-09-30/remove-payment-method-types-checkout-sessions)

The initial instructor transfer attempt was blocked until Connect was set up in the Dashboard and Stripe verified the test instructor's address. The focused order and settlement suite passed 14 tests and 215 assertions after the Checkout compatibility change.

After address verification, the `smartcommerce sandbox` account reported an active transfers capability, enabled payouts, and no outstanding requirements. The ready connected account was associated with a demo instructor on disposable MySQL for the settlement test. A $29.00 Stripe test Checkout opened course access. The Laravel settlement command transferred $23.20 to the connected account. A $10.00 partial refund reversed $8.00 and preserved course access. Refunding the remaining $19.00 revoked course access and reversed the remaining $15.20. The Laravel settlement ledger and the Stripe Transfer API both showed a total reversal of $23.20. This verified movement into the connected Stripe balance and its reversal in Sandbox.
