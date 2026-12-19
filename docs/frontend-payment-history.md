# Student payment history

[Student Payment History #138](https://trello.com/c/64F3PgWG/138-student-payment-history) adds `/student/payment-history`. The [history page](../client/src/pages/StudentPaymentHistory.jsx) uses the [order list](../client/src/features/payments/OrderList.jsx) and existing Redux thunk to read the signed-in learner’s paginated orders. The URL preserves the selected status across pages. The payment-return page links here.

The interface shows Laravel’s order and course IDs, date, amount, currency and status, with separate loading, empty and failure states. The student order resource supplies no receipt link or course title. The Figma file search returned no dedicated history frame, so the page uses the project’s reporting palette and a horizontally scrollable table on narrow screens.

Lint, build and Node assertions for URL filters, pagination, labels and date fallback passed. Use an authenticated seeded learner to verify ownership, transitions between status filters and pages, and the empty and unauthorized states. Shared sign-in and dashboard navigation remain team integration items.
