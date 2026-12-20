# Student dashboard overview layout

`/student/dashboard` places Learning Activity, Upcoming Deadlines, and Assignment Breakdown in one row on wide screens. On tablets, the chart spans the row above the other two panels. On phones, the panels stack. `StudentDashboard.jsx`, `DashboardHeader.jsx`, and `StudentDashboard.css` implement the layout, move the date beside the greeting, and remove excess space above the chart.

With the local client running, sign in as a student and open `/student/dashboard`. In Brave at 1280 × 662, all three panels fit on screen without scrolling and all seven day labels rendered. At 390 × 844 the panels stacked with no horizontal overflow. The deadlines’ Next and Previous controls worked, with two tasks shown per page. The production build passed.
