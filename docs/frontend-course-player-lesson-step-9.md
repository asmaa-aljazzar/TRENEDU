# Course Player completion toasts

[LessonCompletion.jsx](../client/src/pages/student/lesson/LessonCompletion.jsx) sends a success toast after Laravel confirms completion or undo. A 401 or 419 response shows a warning asking the student to sign in again. Other save failures show an error toast and keep the message beside the button. [ToastBridge.jsx](../client/src/components/shared/toast/ToastBridge.jsx) maps the types to Sonner's icons and colors. No countdown bar is used.

Lint and build passed, with the existing bundle-size warning. A local check confirmed that all three Sonner methods exist, Redux keeps the types, and dismissing one toast leaves the others queued. The progress update and notification appearance were not tested in the browser.
