# Student deadline pagination

The Upcoming Deadlines panel on `/student/dashboard` displays up to two tasks per page in the original due-date order. `UpcomingClasses.jsx` paginates the dashboard’s existing task preview and uses the shared Previous and Next controls. `StudentDashboard.css` styles the controls. The dashboard API still supplies the nearest ten tasks.

Open the student dashboard with at least three upcoming tasks, then check Next, Previous, and the disabled controls at both ends. The production build, targeted ESLint, and diff check passed. Live navigation in a student session remains unverified.
