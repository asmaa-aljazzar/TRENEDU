# Student onboarding and learning flow

- [Student account pages](../client/src/pages/public/StudentAccount.jsx) connect `/register`, `/verify-email`, `/email-verified`, `/forgot-password`, and `/reset-password` to Laravel's existing session and email endpoints. Sign-in from a course returns to that course. A student who opens the main login directly goes to `/student/dashboard`.
- [Student navigation](../client/src/layouts/student/StudentLayout.jsx) connects the player to the dashboard, progress, materials, recommendations, catalog, and payment history. Dashboard links also provide entry points to the catalog, progress, and payment history.
- [Student assessments](../client/src/pages/student/StudentAssessment.jsx) open from dashboard deadlines or the lesson player at `/student/courses/:courseId/lessons/:lessonId/tasks/:taskId`. Students can answer multiple-choice or written quiz questions, submit assignment text or an HTTP(S) file URL, and see the status and grade for each attempt. The Laravel API continues to enforce enrollment, deadlines, and answer validation.
- [Vite configuration](../client/vite.config.js) makes the developer dock opt-in. The dock produced the “Unauthorized” notice seen on public pages. Set `TRENEDU_VITE_DEVTOOLS=1` before starting Vite to enable it for development.

## Run and verify

Start the Laravel API and Vite with the configured frontend origin and Sanctum stateful domains. Use a seeded local database and a test mail transport such as Laravel's log mailer.

1. Open a free course as a guest and follow **Log in to enroll** and **Create a student account**. Open the verification link while signed in, then return to the course and enroll.
2. Open a lesson, complete it, reload, and check the dashboard and course progress. Open an assessment from the lesson or a dashboard deadline and submit it.
3. For an assignment, publish a grade from the owning instructor's submission queue and sign back in as the student to check the grade. For an open multiple-choice quiz, check the automatic result.
4. Sign out and follow **Forgot password?** through the reset email, then sign in with the new password.

Browser verification used a disposable seeded SQLite database and Laravel's log mailer. A fresh student registered, resent verification, followed the signed link, returned to the original course, enrolled for free, and saved lesson progress across a reload. A written assignment persisted across a reload, reached the instructor queue, and showed the published 86% grade to the student. A second attempt accepted a file URL alone. The seeded quiz showed its closed state, then scored 100% after its deadline was opened in the disposable database. Password reset, sign-in with the new password, payment-history navigation, and the paid checkout summary also worked. The public course page showed no developer dock error after the configuration change.

Frontend lint and production build passed. Laravel passed 173 tests with 2,251 assertions. The build reported a bundle-size warning. Live email delivery and Stripe-hosted payment and fulfillment remain unverified in the browser.
