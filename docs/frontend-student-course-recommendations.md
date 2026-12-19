# Student Course Recommendations

This is Sondos's ninth task on the **By Developer** sheet. Open `/student/course-recommendations` directly or use the link on Course Progress. The page and loader are under `client/src/pages/student/`. The result list is under `client/src/components/student/CourseRecommendations/` and reuses the catalog course cards and styles. The existing student session action handles sign-in and sign-out. Comments mark the navigation, session controls, feedback and course list for future shared components. No stylesheet was added.

The loader calls `GET /api/student/recommendations` using the signed-in learner's session. The page preserves Laravel's ranking and default limit of ten. Course cards open public details, which link back to recommendations when opened from the list.

## Manual test cases

Run `npm run dev` from `client` with the seeded Laravel API on port 8000. Open [Course Recommendations](http://localhost:5173/student/course-recommendations) in a private window. The local demo password is `DemoAccess2026!`.

| Case | Steps | Expected result |
| --- | --- | --- |
| Guest | Open the page signed out. | The API returns 401. The sign-in form is visible and there are no course cards. |
| No eligible recommendations | Sign in as `student@trenedu.test`. | The page shows **No course recommendations available.** All three published demo courses already have an enrollment record for this account, including the revoked MySQL enrollment. |
| Personalized ranking | Sign out, then sign in as `student.second@trenedu.test`. | **React and Sanctum Integration** is first, then **Practical MySQL for Laravel**. **Laravel API Foundations** is absent because this learner already completed it. |
| Details and return | Open the React course card, use **Back to recommendations**, and refresh. | The same two courses appear in Laravel's order. |
| No learning history | Sign out, then sign in as `student.new@trenedu.test`. | All three appear in order. **Laravel API Foundations**, **React and Sanctum Integration**, then **Practical MySQL for Laravel**. |
| Unverified account | Sign in as `student.unverified@trenedu.test`. | The recommendations request returns 403. The page displays an access message and hides the cards. |
| Retry | Block `/api/student/recommendations` in browser DevTools and reload. Restore the request and select **Try again**. | An error appears while blocked, and the ranked list returns after retry. |
| Sign out | Select **Sign out** from a populated list. | The cards disappear and the sign-in form reappears. |

## Verification

Edge passed every case above using the seeded Laravel API at a 390-pixel viewport. The retry test simulated a blocked request. The existing Course Details return links for Browse Courses and Search Results also passed. ESLint, the Vite production build, and git diff --check passed.
