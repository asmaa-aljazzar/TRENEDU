# Student dashboard search removal

Removed the course search form from `DashboardHeader.jsx`, its state from `StudentDashboard.jsx`, and the corresponding title filtering in `ContinueLearning.jsx`. The dashboard toolbar keeps the upcoming-deadlines link at the right. Continue Learning still offers All courses and Completed.

Open `/student/dashboard` as a student to check the header and switch between the two course filters. Frontend lint, the production build, and `git diff --check` passed.
