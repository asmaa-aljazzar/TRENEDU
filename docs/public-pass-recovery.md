# Public page recovery pass

Updated four guest-facing flows:

- The catalog recommendation CTA says “Log in for recommendations” for guests, carries `/student/course-recommendations` through sign-in, and keeps “Try recommendations” for signed-in learners.
- Missing `/courses/:slug` entries show “Course not found” and a catalog link instead of the raw Laravel 404 and generic retry.
- `/checkout/success` and `/checkout/cancel` without a valid order reference offer Browse courses and Payment history links.
- Public mobile navigation listens for Escape while open, closes from any focused element, and returns focus to the menu button.

Relevant files: `client/src/pages/public/CatalogEntry.jsx`, `CourseEntry.jsx`, `CheckoutResult.jsx`, and `client/src/layouts/public/PublicLayout.jsx`. No API contract changed. Run `npm run lint` and `npm run build` from `client`; both passed. Browser verification covered the guest recommendation CTA and sign-in return, a missing course, an invalid checkout return, and Escape at a 390 px viewport with focus outside the header. Signed-in CRUD and checkout payment were not exercised in this pass. The build retains its existing large-chunk warning.
