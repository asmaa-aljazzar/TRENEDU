# Student Course Progress

This is Sondos's eighth task on the **By Developer** sheet. Open `/student/course-progress` directly or select **View course progress** from Course Materials. The page and loader are under `client/src/pages/student/`. The display component is under `client/src/components/student/CourseProgress/`. Placeholder comments mark the navigation, selector, status feedback, summary, and lesson list. No stylesheet was added.

The loader reads enrolled courses, the lesson outline, and `GET /api/student/courses/{course}/progress`. The summary uses Laravel's totals and percentage. The outline shows every lesson, including those without progress rows. The page is read-only. Course Materials and Course Progress reuse the student session controls, enrollment filtering, and pagination helper outside `components/shared`.

## Manual test cases

Run `npm run dev` from `client` with the seeded Laravel API on port 8000. Open [Course Progress](http://localhost:5173/student/course-progress) in a private window. The local demo password is `DemoAccess2026!`.

| Case | Steps and expected result |
| --- | --- |
| Guest and invalid password | Open the page signed out. A sign-in form appears. A wrong password shows **Check your email and password** and leaves progress hidden. |
| Partial progress | Sign in as `student@trenedu.test` and select **Laravel API Foundations**. Expect **1 of 2 lessons completed (50%)**. **Build your first route** is Completed and **Validate and test a request** is Incomplete. |
| Lesson navigation | Click **Validate and test a request**. Course Materials opens with that lesson selected. **View course progress** returns to the same course. |
| Zero progress | Select **React and Sanctum Integration**. Expect **0 of 2 lessons completed (0%)**. Both **Start a Sanctum session** and **Load the course dashboard** are Incomplete. Refresh and confirm the same course is selected. |
| Completed course | Sign out and open the base progress URL before signing in as `student.second@trenedu.test`. Only **Laravel API Foundations** is listed. Expect **2 of 2 lessons completed (100%)**. |
| Revoked course | As `student@trenedu.test`, copy the course ID from the materials link on the public details page for **Practical MySQL for Laravel**. Open `/student/course-progress?course=<id>`. The progress request returns **403** and the page hides course progress. |
| Missing course | As a signed-in learner, open `/student/course-progress?course=900000`. The page shows **Course not found**. |
| No enrollments | Sign in as `student.new@trenedu.test` at the base URL. The empty enrollment message appears. |
| Retry and sign-out | Block the progress API request in DevTools and reload. Restore the request and select **Try again**. The progress returns. Sign out and confirm the form reappears. |

## Verification

Edge passed the seeded 50%, 0%, and 100% cases, lesson links, selected course after refresh, sign-in and sign-out, revoked access, missing course, and empty enrollment. The browser also verified the 390-pixel layout and recovered from a simulated request failure. ESLint, the Vite production build, and git diff --check passed.

The existing Course Materials browser smoke test passed after the session controls and course loading logic were reused.
