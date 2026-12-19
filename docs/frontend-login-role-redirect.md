# Login destinations by role

`client/src/pages/public/Login.jsx` reloads `/api/user` after sign-in and uses the returned role for navigation. Students open `/courses`, instructors open `/instructor/profile`, and admins open `/` while the admin frontend is pending. A requested workspace URL is preserved when its role matches the account. Opening `/login` with an active session uses the same rules.

With Laravel and Vite running, open `/login` in a fresh browser session and sign in with each local demo account. Also open `/instructor/quizzes` while signed out and try each role from the resulting login screen. A student should reach `/courses`, and an instructor should return to Quiz Studio.

ESLint, the production build, and seven direct destination checks passed. A fresh browser sign-in as the demo student landed on `/courses`. Separate HTTP sign-ins confirmed the demo instructor and admin roles from `/api/user`. Their browser redirects were covered by the direct destination checks.
