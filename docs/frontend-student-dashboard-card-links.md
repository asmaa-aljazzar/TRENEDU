# Student dashboard card links

The Completed Courses card links to `/student/my-courses` from its View courses action. The Next Quiz card still shows the next date. Its View schedule action was removed.

`DashboardStats.jsx` sets the destinations and `StatCard.jsx` renders the action only when present. The unused dashboard callback that switched Continue Learning to Completed was removed. The All courses and Completed filters are still available directly.

Open `/student/dashboard` and select View courses from Completed Courses to verify the My Courses destination. Frontend lint, the production build, and `git diff --check` passed.
