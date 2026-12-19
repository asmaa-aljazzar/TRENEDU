# Shared dropdown styling

The frontend uses the shared React Aria `Dropdown` in `client/src/components/shared/Dropdown.jsx` and `Dropdown.css` for selection fields across the public catalog, student workspace, instructor tools, assessments, reporting, and payments. The trigger and popup use the site's colors, spacing, and focus styles. The popup marks the selected option and can scroll when space is limited. Named fields remain part of form submission.

The payment filter in `client/src/features/payments/Payments.module.css` uses a compact container for the shared dropdown, replacing styles targeting the former native select.

Run `npm run dev --prefix client` with the local Laravel API running. In the browser, open `/student/course-progress` as a student with multiple enrolled courses. Open the Course dropdown with Enter or Space, move with the arrow keys, select with Enter or a click, and dismiss with Escape. This was verified locally, including the route updating to the selected course. On `/courses`, choosing Beginner and Free submitted both filters in the URL. Choosing Any level and applying again cleared the level while retaining Free.

Browser verification covered course progress and the public catalog. Instructor forms, reporting, and the payment status filter were covered by source review and frontend lint/build checks.
