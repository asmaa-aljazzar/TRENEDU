# Frontend action spacing

Updated checkout and password recovery action groups so adjacent controls have a consistent Tailwind gap and wrap cleanly. `PaymentRequestError` now groups its login/retry action with optional related navigation. The checkout error passes its “Back to course” link into that group. The reset password page groups “Request a new link” and “Back to log in” and spaces its return link below the form.

Files and routes: `client/src/features/payments/PaymentRequestState.jsx`, `client/src/pages/public/Payment.jsx` (`/courses/:slug/checkout` and the student checkout route), and `client/src/pages/public/StudentAccount.jsx` (`/reset-password`, `/forgot-password`).

Verification: `npm run lint` and `npm run build` passed from `client`. Browser checks showed separated, side-by-side actions on an unauthenticated paid-course checkout and the tokenless reset page. Other existing action groups use `actions` or a Tailwind flex/gap class; no changes were needed there. Responsive wrapping is provided by `flex-wrap` and `gap-3` but a narrow viewport was not checked in the browser.

Asset decision: existing photographs under `client/public` are referenced by fixed URL paths, including Tailwind background image utilities; the hero video, poster, fonts, icons, and favicon also use fixed public paths. They remain in `public` so those references continue to work. Assets imported directly into React can instead live under `client/src/assets` when added later.
