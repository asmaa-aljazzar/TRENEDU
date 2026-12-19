# Instructor reporting in the shared Studio

The [router](../client/src/app/router.jsx) now serves `/instructor/analytics` inside [Studio](../client/src/layouts/Studio.jsx). The workspace keeps its existing index, profile, quiz, and submissions routes and adds a Teaching overview navigation link. Studio handles guest and role checks before opening the report.

[Reporting requests](../client/src/features/reporting/instructorReports.js) and [report sections](../client/src/features/reporting/ReportSections.jsx) use paths relative to the shared Axios `/api` base URL. The previous `/api/api/user` request returned 404 on Laravel. The screen now uses the existing instructor dashboard, paginated courses, enrollments, progress, assessments, submissions, and reviews. The labeled selectors and the single workspace main landmark support keyboard and assistive technology navigation.

Run `npm run lint` and `npm run build` in `client/`. Sign in to the seeded instructor account, open Teaching overview, switch courses, and choose a learner, lesson, and assessment. Compare the rendered dashboard counts and report selections with the corresponding Laravel responses. The [integration report](moutasem-main-integration.md) records the browser evidence and remaining metric definitions for #15, #163, and #156.
