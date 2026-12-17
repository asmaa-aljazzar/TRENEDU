# Backend verification

Run the full local verification from the repository root on Windows:

```powershell
rtk proxy python server/scripts/verify-local.py
```

The runner creates a disposable MySQL instance with two databases and a temporary browser profile. It verifies the migrated and seeded API in Chromium from a separate frontend origin, then runs PHPUnit on MySQL. It uses PHP 8.4 and MySQL 8.4 from Wamp by default. Pass `--php`, `--mysqld`, or `--browser` to select other installed executables. Use `--browser-only` for the browser flow or `--suite-only` for PHPUnit on MySQL. If the command sandbox prevents Chromium from starting its subprocesses, run the browser flow in a regular local terminal.

The browser flow checks the public catalog, unauthenticated access, rejected requests without CSRF, credentialed login and logout, enrolled lesson and task reads, progress updates, free enrollment, and the instructor and admin dashboards. The browser uses a small test page on a different local port. The React application can use the same credentialed requests when its pages are built.

The MySQL suite tests schema migrations and rollback, authorization, course and billing flows, and the demo seeders. The paid course tests exercise Checkout and signed webhook delivery with an SDK test double, including enrollment, access to the lesson, and a full refund preserving learner progress. Subscription tests exercise paid invoices, renewal, cancellation, and refund handling with Stripe fixtures.

Chromium passed the separate-origin smoke test against seeded MySQL on 2026-12-17. The smoke test uses the same credentialed HTTP contract that React will use. MySQL and SQLite each passed all 155 tests and 2,018 assertions.

## Stripe sandbox verification

Use an isolated Stripe sandbox. Keep its key and webhook signing secret in local environment configuration. Use the setup and event list in the [course orders guide](step-5-orders.md) and [subscription guide](step-5-subscriptions.md). [Stripe sandbox documentation](https://docs.stripe.com/sandboxes) and [Stripe webhook documentation](https://docs.stripe.com/webhooks)

1. Configure `STRIPE_KEY`, `STRIPE_WEBHOOK_SECRET`, and the two recurring premium Price IDs for the sandbox. Enable its customer portal for invoices, payment method updates, and cancellation.
2. With the Stripe listener forwarding to `/api/stripe/webhook`, sign in as `student.new@trenedu.test`. Create Checkout for `demo-practical-mysql-for-laravel`, complete it using a [Stripe test card](https://docs.stripe.com/testing), and check that the order becomes completed and course lessons open. Issue a full sandbox refund and verify the enrollment is revoked and stored lesson progress is retained.
3. Sign in as `instructor.sandbox@trenedu.test`. Complete premium Checkout and verify that premium activates after payment confirmation. Check renewal with a sandbox test clock where configured and cancellation through the customer portal. [Stripe Billing simulations](https://docs.stripe.com/billing/testing/test-clocks)

The local Sandbox key, listener signing secret, and Premium Price IDs are configured. The real course payment, refund, transfer, and reversal results are documented in [Recommendations and settlements](recommendations-and-settlements.md). Premium purchases and paid renewals for both plans, portal access, and period-end cancellation are documented in the [Premium subscription guide](step-5-subscriptions.md#sandbox-verification-results).
