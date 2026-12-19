# Student Course Materials and Resources

This is Sondos's seventh task on the **By Developer** sheet. The route is `/student/course-materials`. Public Course Details links to it with the course already selected. The page and loader are under `client/src/pages/student/`, and the resource list is in `client/src/components/student/CourseMaterials/LessonResources.jsx`. The existing Sanctum session request helper moved to `client/src/api.js` for use by the student and instructor pages.

The page reads `GET /api/student/enrollments`, `GET /api/student/courses/{course}/lessons`, and `GET /api/student/courses/{course}/lessons/{lesson}/resources`. The selectors list accessible enrollment candidates and lesson titles. Laravel authorizes the lesson and resource reads. Course and lesson selections are stored in the URL. Resource links accept HTTP and HTTPS and open in a new tab. Placeholder comments mark UI for the shared components. No CSS was added.

## Manual test cases

With the existing seeded Laravel API on port 8000, run `npm run dev` from `client` and open [Course Materials](http://localhost:5173/student/course-materials). The demo password is `DemoAccess2026!`.

| Case | Expected result |
| --- | --- |
| Open Course Materials signed out and enter an incorrect demo password | The sign-in form asks for valid credentials and shows no materials. |
| Sign in as `student@trenedu.test` and select **Laravel API Foundations** | **Build your first route** shows the **Demo lesson worksheet** link. The seeded link uses example.com. |
| Change the lesson to **Validate and test a request**, then refresh | The same lesson remains selected and shows **No resources for this lesson**. |
| Switch to **React and Sanctum Integration** | The lesson selection resets and **Start a Sanctum session** shows that course's worksheet link. |
| From public details, open the materials for **Practical MySQL for Laravel** | The main demo student's enrollment is revoked. Laravel returns 403 and no resources appear. |
| Sign in as `student.second@trenedu.test` | The completed **Laravel API Foundations** enrollment can read materials. The archived course is absent. |
| Sign in as `student.new@trenedu.test` | The page shows the empty enrollment state. Following a direct course materials link returns access denied. |
| Open a valid course with `lesson=900000` in the query | The page shows **Course or lesson not found**. |
| Block the resources request, restore it, and select **Try again** | The resource list returns. Signing out afterwards returns to the form. |

## Verification

Edge passed the cases above against the existing isolated Laravel instance with the original seed data. It also checked a 390-pixel viewport. The worksheet URLs are seed placeholders. Verification covered the links rendered by the page, with no external file download.

ESLint, the Vite production build, git diff --check, and the existing Course Performance Reports session regression check passed.
