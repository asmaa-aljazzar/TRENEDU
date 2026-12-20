# Course authoring and workspace navigation

- The Explore page at `/` is the default destination for a student who signs in directly. Sign-in from a course or a protected student page still returns to the requested page. The public navigation and Explore hero show an account link after sign-in.
- The student dashboard groups logout under the username in the sidebar. Logout still returns to `/login`. The desktop sidebars match the viewport height and scroll internally when their links need more space. Small screens use navigation above the content.
- Approved instructors can open **My courses** at `/instructor/courses`, create a draft, and add ordered lessons to owned draft or rejected courses. Lessons accept a YouTube video URL, extract its video ID, and support notes. Each lesson links into the existing assessment studio. Course and lesson creation use the existing Laravel write endpoints. `GET /api/instructor/course-categories` supplies the category selector, including categories with no published courses.

Start Laravel and Vite with seeded local data. Sign in directly as a student and check Explore, the student dashboard link, and logout from the username menu. As the approved instructor, open **My courses**, create a draft with a category, add a lecture, and reload to check persistence.

Browser verification used a disposable seeded database. A student landed on Explore and could open the dashboard without a sign-in button showing. The username menu revealed logout, which returned to the shared sign-in page. The student and instructor sidebars matched a 480px viewport and scrolled internally. An approved instructor created a draft course, saved two lectures, confirmed persistence after reload, and opened Quiz Studio with the correct course and lecture selected.

Courses start as drafts. The existing review and publication workflow controls when they appear in the student catalog.
