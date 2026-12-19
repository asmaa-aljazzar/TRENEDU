# Student dashboard sidebar links

Removed My Courses, Learning Activity, Assignments, and Schedule from the [shared student sidebar](../client/src/components/student/StudentDashboard/DashboardSidebar.jsx). The change applies to the dashboard and profile, which both use that component. Dashboard sections and their content are still available on the dashboard.

To verify, sign in as a student and open the dashboard and profile. The sidebar should show Dashboard and the other existing workspace links with the four removed links absent. Frontend lint and the production build passed. The build still reports the existing chunk-size warning.
