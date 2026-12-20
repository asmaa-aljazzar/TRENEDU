# Instructor dashboard and authoring actions

The instructor workspace now presents its key authoring actions from the dashboard, displays charts from the existing instructor dashboard API, and no longer offers the learner catalog as instructor navigation.

## Changes

- The dashboard links directly to course creation, lesson management, and assignment/quiz creation.
- Charts show course status, enrollment status, and enrollments across the five courses with the most enrollments.
- Instructor navigation names the course builder and assessment tools by their actions.
- Instructor accounts visiting learner-only routes return to the instructor dashboard. Instructor accounts do not get learner enrollment or checkout actions from course pages.
- Course editing remains limited to draft and rejected courses, matching existing backend authorization; the assessment screen explains this and links to course creation.

## Verification

- Frontend build and lint pass; the existing frontend tests pass.
- Browser verification showed three charts and three authoring actions on the instructor dashboard, and direct `/student/browse` navigation returned instructors to the dashboard.
- The course and lesson authoring panels are accessible from the dashboard. Existing Laravel course, lesson, and task feature tests passed (28 tests, 410 assertions).
- No backend authorization changes were made.

## Open work

- Published-course editing remains intentionally disabled under the current API policy. If instructors should edit published course content, that requires an explicit policy and learner-impact decision, not a frontend-only change.
