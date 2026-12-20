# Verification account navigation

## Change

Unverified signed-in students can choose **Log in** or **Sign up** from the public header or the email verification page. These actions sign out the pending session first, then open the selected guest route. This prevents guest-only authentication routes from sending the student straight back to verification. The options also appear in the mobile public menu.

## Files and routes

- `client/src/features/student/studentVerification.js`: shared sign-out helper for leaving verification.
- `client/src/layouts/public/PublicLayout.jsx` and `.css`: header actions and responsive layout.
- `client/src/pages/public/StudentAccount.jsx`: verification page actions.
- Routes: `/verify-email`, `/login`, `/register`.

## Verification

- `npm run lint` and `npm run build` passed in `client/`.
- `git diff --check` passed.
- In the browser, signed in as `student.unverified@trenedu.test`, reached `/verify-email`, used header **Log in** to reach the login form, signed in again, and used verification page **Sign up** to reach the registration form.

## Open work

- No known issue with these navigation paths. The mobile menu was reviewed in code but not exercised in the browser in this step.
