# Admin workspace and transactions

- [Admin dashboard](../client/src/pages/AdminDashboard.jsx) is the default destination after administrator sign-in. It uses the existing `GET /api/admin/dashboard` response for platform totals, recent course transactions, and recorded course revenue by currency.
- [Admin workspace](../client/src/layouts/AdminLayout.jsx) groups `/admin/dashboard`, `/admin/transactions`, and `/admin/transactions/:orderId` under one role check, navigation menu, and logout. Guests who open a protected admin URL return to it after signing in as an admin. Laravel continues to authorize every admin API call.
- The dashboard links to the full register and to recent transaction details. The register still preserves the selected status and page when returning from details. The public homepage links back to the dashboard when an admin is signed in.

With Laravel and Vite running against seeded local data, sign in with the demo admin. Open Transactions, select Refunded, open an order, and use Back to transactions to check the filter. Sign out and open that order's URL directly, then confirm sign-in restores the URL and its query parameters. Repeat with a student or instructor to check that admin records stay restricted.

Browser verification covered fresh sign-in, the totals and revenue table, dashboard and public homepage links, the refunded register and order detail, filter restoration, protected deep links, and logout. Student and instructor accounts landed in their own workspaces and could not open admin data. These checks used existing demo orders and did not modify them.

Frontend lint and build passed with the existing bundle-size warning. The transaction register still uses its existing API contract for status and pagination. Other admin operations described in project memory are outside this workspace and transaction update.
