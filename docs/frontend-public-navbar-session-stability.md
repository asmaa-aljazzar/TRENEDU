# Public navbar session stability

`client/src/layouts/public/PublicLayout.jsx` keeps the resolved session across public page navigation and refreshes when the auth session changes or the user enters or leaves email verification. `client/src/services/api.js` now signals successful registration alongside login and logout. My Studio is rendered as the instructor account action only.

With the local frontend running, sign in as an admin and navigate between Explore, Courses, and Instructors. The live check confirmed that Admin dashboard stayed visible throughout and My Studio did not appear. The production build, targeted ESLint, and diff check passed. Fresh registration, login, logout, and instructor sessions were not exercised in the live check.
