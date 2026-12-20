# Student navbar layout and account menu

`StudentNavbar.jsx` adds a Profile entry above Log out in the account menu. It leads to `/student/profile` for students and `/instructor/profile` for instructors in the learner workspace. Escape closes the menu and restores focus to its chevron. The menu also closes when focus moves elsewhere or a user selects Profile.

`StudentDashboard.css` gives the desktop navigation a single row with space for the name and logo. At widths of 1260px or less, the menu button reveals workspace navigation. The profile name truncates when needed on very narrow screens.

In Chromium, the seven links fit on one row at 1440px, 1280px, and 1261px. The compact header and account menu fit at 1260px, 390px, and 320px. Verified keyboard navigation to Profile, menu dismissal and focus restoration, and sign-out with the local student account. Targeted ESLint and the production build passed.
