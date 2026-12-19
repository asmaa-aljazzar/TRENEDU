# Admin transactions

[Admin Transactions #139](https://trello.com/c/5qtNV1IC/139-admin-transactions-page) adds `/admin/transactions` and `/admin/transactions/:orderId`. The pages use the existing admin order thunks after verifying the user role through Laravel. The list shows the supported server fields and provider references, and the detail page preserves the list's status and page on return.

The [admin reporting frame](https://www.figma.com/design/v8JuHGpHc18ZUrGHMiyzpZ/TRENEDU?node-id=16-1343) supplies layout and color references. Figma has no dedicated transaction frame. The order endpoint supports status and pagination. Date filters, filtered financial totals, and readable course and learner names require backend support. The register displays course and learner IDs and provider references from the API.

Lint, build and Node assertions for pagination and filter round trips passed. Test with seeded admin and non-admin accounts, an empty filter result, and a details round trip across multiple pages. Verify that a non-admin cannot fetch the list or detail and that no payment-card data appear. Live role verification and the shared admin navigation are pending.
