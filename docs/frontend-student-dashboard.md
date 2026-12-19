# Student dashboard frontend

The [student workspace data update](frontend-student-workspace-data.md) replaced the demo behavior described in this handoff with live Laravel data.

The student dashboard uses TRENEDU’s ivory and burgundy Figma palette and the supplied dashboard reference for the layout. It includes a workspace sidebar, four summary cards, a learning chart, upcoming classes and a quiz date, assignment status, and a course progress table. The layout adapts to desktop and mobile.

| File under `client` | Purpose |
| --- | --- |
| `src/app/router.jsx` | Registers `/student/dashboard` under the main application layout. |
| `src/pages/StudentDashboard.jsx` and `StudentDashboard.css` | Compose and style the dashboard and coordinate course search and filters. |
| `src/components/student/StudentDashboard/` | Dashboard sections, reusable cards, chart controls, course search results, and the lesson preview. |
| `public/student-dashboard/` | Existing TRENEDU course artwork and the local Manrope and Space Grotesk fonts with their licenses. |

The JSX imports a single dashboard stylesheet. This fixes the build errors from the two missing component CSS imports.

From `client`, run `npm run dev` and open [the student dashboard](http://localhost:5173/student/dashboard). The chart period controls, course search, completed-course filter, and lesson previews work with sample data. The Resume and Review actions open a lesson preview. Real enrollment and progress data, student identity, and navigation to the full lesson experience remain integration work. The [student dashboard API](project-memory/step-5-student-dashboard.md) is the reference for the course and task data available from Laravel.

Verified with `npm run build` and `npm run lint`. In Chromium, checked the development and production views, the 1440 px desktop and 390 px mobile layouts, chart selection, live search and its empty state, completed-course filtering, lesson preview and Escape dismissal, and schedule navigation. The mobile production view had no horizontal page overflow.
