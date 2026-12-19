# Payment session cleanup

The shared Laravel authentication client now signals successful login and logout, including an already signed-out logout response. The application Store calls `resetPayments()` on each session change. Payment thunks abort their in-flight requests, and payment and reporting views discard results captured under the previous session. The dashboard and profile sign-in form and sidebar logout now use the same auth client as public sign-in, instructor routes, and student workspace actions.

- [Shared Axios clients](../client/src/services/api.js) use the Laravel origin for Sanctum and a single `/api` prefix for resource requests.
- [Application Store](../client/src/app/store.js), [payment thunks](../client/src/features/payments/paymentsSlice.js), and [resource hook](../client/src/features/payments/paymentView.js) clear state, cancel requests, and ignore late outcomes.
- The Studio logout primes the Sanctum CSRF cookie. A failed logout leaves the existing session and payment state available for retry.

From `client/`, run `npm run lint`. With Laravel and Vite running, open payment history or the transaction register, sign out, and sign in with another demo account. Compare the displayed orders with the new account's Laravel results. The temporary isolated regression harness passed both cases covering abort and reset across account changes, plus expired and failed logout. Browser results are recorded in the [integration report](moutasem-main-integration.md).
