# Instructor invitation link in the landing footer

The link and page described below were later removed. See [the removal handoff](frontend-footer-instructor-invitation-removal.md).

The guest landing footer in `client/src/layouts/public/PublicLayout.jsx` now shows **Join as an instructor** under **Your account**. The link opens `/join-as-instructor`, registered in `client/src/app/router.jsx`. `client/src/pages/public/JoinInstructor.jsx` explains the existing admin invitation process and links to sign-in.

To verify, open the home page as a guest and click the footer link. Confirmed in Edge that the link opens the new page and displays its heading. Targeted ESLint and the Vite build passed. Vite reported a chunk-size warning. Invitation delivery was outside this check.
