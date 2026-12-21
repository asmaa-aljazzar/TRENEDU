# Transaction detail and ordering

The admin transaction detail at `/admin/transactions/:orderId` groups all nine label and value pairs in a compact responsive grid. Long payment references wrap. The status text, date formatting, loading and error states, and the return link with the previous list query are preserved.

The transaction register and learner order history filter by status when requested and sort by descending order ID in `OrderController`. Recent transactions on the admin dashboard sort by descending `created_at`, then descending ID, in `AdminDashboardController`. Neither uses payment completion time as its sort key.

Verified in Chrome with a mocked order at desktop width. All nine entries appeared, the long reference stayed inside the panel, and the return link kept the page and status query. The targeted Laravel order tests passed.
