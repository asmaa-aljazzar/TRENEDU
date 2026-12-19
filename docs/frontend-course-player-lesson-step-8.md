# Course Player completion and shared UI review

The lesson and curriculum currently use the shared skeleton. Resource loading uses a local status message. Keep the initial progress placeholder small enough to match the completion button, and keep the button disabled with a saving label while an update is in flight.

Sonner and the Redux bridge are mounted in `main.jsx`. No current page dispatches `showToast`. Completion and undo are reversible, so they can use a toast after a successful save and leave the current status visible beside the button.

The shared confirmation provider wraps the router. No current page requests a confirmation. Use it when an action needs a decision before proceeding, such as discarding edits. No role-switch integration was found for clearing toasts or canceling a pending confirmation.

The progress API helpers now live in `lessonProgressApi.js`. `LessonCompletion.jsx` is mounted between the reading and resources sections and uses the shared skeleton during the initial progress request. The browser loaded lesson 1 as completed and showed the styled **Mark as incomplete** button. [Step 9](frontend-course-player-lesson-step-9.md) covers notifications.

Lint and the production build passed. The build reports the existing bundle-size warning. The saved status was verified in the browser. The progress toggle was not exercised in this review.
