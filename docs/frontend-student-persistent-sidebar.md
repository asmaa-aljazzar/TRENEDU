# Persistent student sidebar

Dashboard, profile, payment history, progress, materials, recommendations, catalog browsing, course details, checkout review, lessons, and assessments now share the same [student layout](../client/src/layouts/student/StudentLayout.jsx). Navigation swaps the page content while the sidebar stays mounted. The active link follows the current route, and the username menu retains its open state. The sidebar has one Payment history link.

Sign in as a student and open the username menu. Follow the sidebar links, open a course and lesson, and return through the sidebar. The same menu should remain open on each student page. Public routes and Stripe-hosted checkout use their own layouts.

Browser verification covered the sidebar links, course details, the lesson player, an assessment, checkout review, and logout. The link list and the open username menu persisted. Frontend lint and build passed. The build reported the existing chunk-size warning.
