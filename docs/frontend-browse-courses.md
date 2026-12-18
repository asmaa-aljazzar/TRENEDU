# Browse Courses · 2026-12-18

Sondos’s first entry on All Pages is public. The /courses child route in client/src/app/router.jsx renders pages/student/ShowAllCourses.jsx with ShowAllCourses.css and components/student/ShowAllCourses/CourseCard.jsx under client/src. It requests GET /api/courses through api.js with nine items per page and optional free or paid filtering. Course details remain separate.

Installed locked client dependencies and copied client/.env.example to the ignored client/.env. With Laravel configured on localhost port 8000, run `npm.cmd run dev` in client and visit /courses as a guest. Check free and paid filters, pagination, empty results and retry after an outage.

ESLint, Vite production build and git diff --check passed. No browser or live integration check completed. Port 8000 was unreachable and server/vendor and server/.env were absent.
