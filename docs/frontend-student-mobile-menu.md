# Student mobile navigation menu

At widths of 720px or less, the [shared student sidebar](../client/src/components/student/StudentDashboard/DashboardSidebar.jsx) groups its workspace links under a hamburger toggle. Selecting a destination or pressing Escape closes the menu and returns focus to the toggle. The account menu stays separate, and desktop shows the regular sidebar.

Browser verification at 390px covered the closed default, opening, navigation from recommendations to materials, and Escape dismissal. At 1280px the regular sidebar was visible and the toggle was hidden. Frontend lint and build passed.
