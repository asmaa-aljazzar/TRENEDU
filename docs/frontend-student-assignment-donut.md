# Student assignment distribution chart

The Assignment Breakdown panel on `/student/dashboard` uses a donut chart with the assignment total at its center. `AssignmentBreakdown.jsx` calculates the segments from the existing counts, and `StudentDashboard.css` draws the ring. The legend shows the exact count for every status.

Open the student dashboard with assignment data and inspect the chart. In the live session, the circle represented one graded and four remaining out of five, and the panel fit in the desktop viewport. The production build and targeted ESLint passed.
