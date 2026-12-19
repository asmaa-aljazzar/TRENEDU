# Stripe return pages

[Payment System #19](https://trello.com/c/Y79j95bc/19-payment-system) adds the [return page](../client/src/pages/CheckoutResult.jsx) for Laravel's `/checkout/success?order_id=…` and `/checkout/cancel?order_id=…` redirects. The [purchase success frame](https://www.figma.com/design/v8JuHGpHc18ZUrGHMiyzpZ/TRENEDU?node-id=16-913) guides the confirmation panel.

The return page calls the existing order-status thunk. It shows confirmed enrollment only after Laravel reports a completed order and returns a matching active or completed enrollment for a published course. A completed payment without usable enrollment gets its own message. Cancelled, failed, refunded and pending states reflect the server order. Closing Stripe can leave an order pending. Refreshing status creates no new order, and invalid or foreign IDs do not expose payment details.

Run `npm run lint` and `npm run build` from `client/`. Both passed. Isolated Node assertions covered payment states and verified that missing, revoked and mismatched enrollment records cannot grant the success UI. Live tests need the shared session flow, the learner course route, and Stripe sandbox with a webhook listener. Confirm paid, failed and cancelled returns and safe retry before closing #19.
