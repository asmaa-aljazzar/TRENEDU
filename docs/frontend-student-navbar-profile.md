# Student navbar profile and active indicator

`StudentNavbar.jsx` removes Profile from the main links and links the student name and avatar to `/student/profile`. The chevron still opens the logout menu. `StudentDashboard.css` moves the active accent from the left edge to the bottom and uses matching corner radii.

From a signed-in student page, click the name or avatar to open Profile, click the chevron to reveal Log out, and select Courses to see the bottom accent on the active link.

Verified in the browser that the identity link opens Student Profile, Enter on the chevron reveals Log out, and Courses has a bottom inset accent. Frontend lint, the production build, and `git diff --check` passed.
