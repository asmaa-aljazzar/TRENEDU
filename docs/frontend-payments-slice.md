# Redux payments slice

Trello card [#148](https://trello.com/c/pWy2dg9Y/148-redux-paymentsslice-checkout-order-status-and-transaction-history) adds the [payment API service](../client/src/features/payments/paymentsApi.js) and [Redux slice](../client/src/features/payments/paymentsSlice.js).

| Thunk | Laravel route | Result |
| --- | --- | --- |
| `createCheckout(courseId)` | `POST /api/student/courses/{course}/checkout` | Sends an empty object. Returns the order and hosted Checkout URL from `data` and `checkout_url`. Laravel returns 201 for a new order and 200 when reusing one. |
| `fetchOrderStatus(orderId)` | `GET /api/student/orders/{order}` | Returns the server's order resource from `data`. |
| `fetchStudentPaymentHistory(query)` | `GET /api/student/orders` | Returns the Laravel page as `{ data, links, meta }`. |
| `fetchAdminTransactions(query)` | `GET /api/admin/orders` | Returns the Laravel page as `{ data, links, meta }`. |
| `fetchAdminTransaction(orderId)` | `GET /api/admin/orders/{order}` | Returns the admin order resource from `data`. |

Lists accept `page`, `per_page` and `status`. Each operation tracks its own status, data and error. A second checkout dispatch is skipped while the first is in flight. Late responses cannot replace a newer request's data. Card entry takes place on the Stripe-hosted page, and the checkout request contains only the course ID in the URL. [Laravel order contract](project-memory/step-5-orders.md)

## Integration

The application [Store](../client/src/app/store.js) registers the reducer under `payments` and uses Redux Toolkit's default middleware. The shared auth flow now dispatches `resetPayments()` and cancels in-flight payment requests on session changes. [Payment session cleanup](frontend-payment-session-integration.md)

The shared Axios client uses credentialed requests and builds the API base from the Laravel origin. Call it with paths relative to `/api`. Use `VITE_API_BASE_URL=http://localhost:8000` in the ignored local `.env` when testing against the default backend address.

## Verification

- **Isolated thunk tests — 12/12 passed.** The actual thunks ran against a temporary Axios adapter. Cases covered Checkout `200` and `201`, order retrieval, student and admin pagination, admin detail, error serialization for `401`, `403`, `422`, and `500`, and reset before late successes and failures. Earlier isolated checks covered retry, cancellation, and stale requests.
- **Application Store integration — 4/4 checks passed.** A Node check imported the application Store through Vite in an isolated frontend copy. It verified initialization of all five operations, Checkout dispatch and duplicate suppression, error isolation between operations, and reset during an in-flight request. The Axios adapter kept these checks offline.
- **Lint and build — passed after Store registration.** From the isolated `client/` directory, `npm run lint` and `npm run build` both exited successfully.
- **Live verification** — Authenticated orders, role restrictions, logout, and account switching passed. Hosted Stripe Checkout and webhook fulfillment need a configured sandbox. [Integration report](moutasem-main-integration.md)
