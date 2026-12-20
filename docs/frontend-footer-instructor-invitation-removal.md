# Instructor invitation page removal

Removed **Join as an instructor** from the landing footer in `client/src/layouts/public/PublicLayout.jsx`, removed `/join-as-instructor` from `client/src/app/router.jsx`, and deleted `client/src/pages/public/JoinInstructor.jsx`. The guest footer's **Your account** section contains only **Log in**.

To check visually, open the home page as a guest and inspect **Your account** in the footer. Verified the source has no remaining references to the removed route or component. Targeted ESLint and `git diff --check` passed.
