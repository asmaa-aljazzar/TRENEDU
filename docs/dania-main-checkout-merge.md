# Dania and main checkout merge

Merged `origin/main` at `be505ba` into `dania`. The conflict in `client/src/pages/CheckoutResult.jsx` was resolved by keeping the payment confirmation flow and student destinations from `main` and applying the shared primary and secondary button classes from `dania`. A confirmed order offers My Courses and Open course in the student workspace.

Verified with targeted ESLint, two frontend payment-session tests, ten Laravel order and lesson tests, and the production build. The build reported a bundle-size warning.
