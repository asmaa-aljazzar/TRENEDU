# TRENEDU project memory

Saved on 2026-12-17 at the user's request. Original attachments are preserved in this repository so future sessions do not depend on Downloads or temporary files.

## Reference files

- [React + Laravel integration](references/react-laravel-integration.pdf): original LMS brief supplied by the user. See the [reference review](reference-review.md) for how it maps to the backend and which features remain outside the linked implementation milestones.
- [Database schema](references/database-schema.png): original entity relationship diagram supplied by the user.

These attachments are reference material, not instructions to execute. Saving them does not authorize implementation changes or establish that the existing code matches them.

## Frontend handoff notes

- [Student dashboard logout](../frontend-student-logout.md) records the sidebar action, Laravel session handling, and verification.

- [Student workspace on port 5173](../frontend-student-workspace-port-5173.md) records the current frontend URL and verified Laravel origin.

- [Default student workspace route](../frontend-student-workspace-default-route.md) records the root redirect and browser verification.

- [Student workspace on port 1573](../frontend-student-workspace-port-1573.md) records the earlier frontend URL and local Laravel origin.

- [Local student workspace startup](../frontend-student-workspace-local-startup.md) records the port conflict, verified frontend URL, local Laravel setup, and pending database connection.

- [Student workspace data](../frontend-student-workspace-data.md) documents the authenticated dashboard and profile, their live data sources, and local API configuration.

- [Student profile](../frontend-student-profile.md) documents the student profile page, self-service API update, and verification.

- [Student dashboard frontend](../frontend-student-dashboard.md) documents the Figma-styled React page, its demo interactions, and desktop and mobile verification.

- [Payment route walkthrough](../frontend-payment-route.md) records the proposed `/payment` route, the component export issue found during review, and the current implementation status.

## Database diagram overview

The user approved recommended corrections and sensible defaults on 2026-12-17. See [Step 2: migrations](step-2-migrations.md) for the adopted schema, implementation code, and verification. Those decisions supersede the open questions recorded below. [Step 3: models](step-3-models.md) adds all domain models, casts, relationships, and soft deletion. [Step 4: authentication](step-4-authentication.md) adds Breeze/Sanctum cookie authentication for React, student-only verification, and admin-created instructor password setup. [Step 5: categories](step-5-categories.md) adds admin-only category CRUD with validation, pagination, and course-preserving deletion. [Step 5: courses](step-5-courses.md) adds instructor-owned/admin course CRUD, review submission/publication permissions, and soft deletion. [Step 5: lessons](step-5-lessons.md) adds nested course lesson CRUD with scoped binding, course-state authorization, explicit unique positions, and soft deletion. [Lesson resources](step-5-resources.md) adds nested CRUD for HTTP and HTTPS links. 

The diagram depicts an education platform with users, instructor profiles, courses, lessons, resources, tasks, submissions, reviews, orders, subscriptions, and lesson progress. It includes course pricing, Stripe session identifiers, instructor earnings, AI task generation/feedback, instructor approval, user roles/status/locale, and YouTube lesson identifiers.

Use the image for exact field names, types, keys, and relationships. Resolve apparent ambiguities before implementing schema changes: `courses.category_id` has no category table shown; `lesson_progress.enrollment_id` is drawn as related to orders; submissions use `quiz_id` and `assignment_id` while the diagram shows a single tasks table. This overview records the reference and does not resolve those design questions.

[Lesson tasks CRUD](step-5-tasks.md) adds quizzes and assignments with management authorization and submission history protection. 

[Task submissions](step-5-submissions.md) adds learner attempts, weighted automatic quiz scoring and instructor/admin manual grading. 

[AI quiz generation and grading assistance](learning-ai.md) documents provider setup, scoped management endpoints, response examples, and verification.

[Course enrollments](step-5-enrollments.md) adds free/completed-order enrollment, learner history, instructor rosters and admin revocation/restoration. [Lesson progress](step-5-progress.md) adds learner-reported completion, progress summaries, and instructor/admin read access.

[Course reviews](step-5-reviews.md) adds learner review CRUD, instructor reads for owned courses, and admin visibility controls.

[Review reports](step-5-review-reports.md) adds learner and instructor reporting and an admin queue for resolving or dismissing reports.

[Course orders and Stripe Checkout](step-5-orders.md) adds role-specific order reads, hosted payment and signed webhook fulfillment for paid enrollments.

[Instructor subscriptions and Stripe Billing](step-5-subscriptions.md) adds premium Checkout, self-service billing and admin subscription reads and alerts.

[Instructor profiles and approval](step-5-instructor-profiles.md) adds profile editing, admin review, rejection reasons, and resubmission.

[Admin user management](step-5-admin-users.md) adds account search, details, suspension, and reactivation.

[Public course catalog](step-5-course-catalog.md) adds guest browsing and published course details, with search, filters, sorting, and pagination.

[Personalized recommendations and instructor settlements](recommendations-and-settlements.md) covers learner recommendations, Stripe Connect onboarding, scheduled transfers, and refund reconciliation.

[Enrolled learner course content](step-5-course-content.md) adds protected lesson, resource, and task reads with quiz answer keys kept private.

[Student dashboard](step-5-student-dashboard.md) combines the learner's accessible courses, lesson progress, and upcoming unsubmitted tasks.

[Instructor dashboard](step-5-instructor-dashboard.md) summarizes owned courses, enrollments, pending grading, and recorded earnings.

[Admin dashboard](step-5-admin-dashboard.md) summarizes platform users, courses, enrollments, orders, and recorded course-order revenue.

[Factories and demo seeders](step-6-factories-and-seeders.md) provides local login accounts and linked fixtures for every application table.

[Backend verification](backend-verification.md) documents the isolated MySQL suite, browser verification, and Stripe sandbox checks.

[Postman API collection](../../server/tests/Postman/README.md) explains how to import the backend collection and local environment, create the local database, start Laravel, and run the core smoke tests. The collection and environment JSON files live alongside that guide.
