# Checkout enrollment confirmation

The checkout success page now calls `POST /api/student/orders/{order}/confirm` when the order is pending. Laravel authorizes access to the order, retrieves its stored checkout session directly from Stripe, and checks the payment and refund details. A verified payment uses the same transaction as the webhook to complete the order and create the enrollment. The success page links to My Courses once enrollment is confirmed.

To verify in Stripe test mode, complete a paid checkout as a student and follow the success redirect. Confirm the order and enrollment appear even when the webhook has not yet arrived. Open My Courses and confirm the course is listed. Refresh the success page to check that the enrollment is not duplicated.

Browser verification used the existing Stripe test order #7 for `omar`. Checkout reported that the order was awaiting confirmation. Opening the success page as the same student confirmed the order and displayed “You’re enrolled.” Opening My Courses immediately afterward showed `omar` without refreshing. The local database confirmed a Stripe test session, a completed order, and an active enrollment. No new payment was submitted.
