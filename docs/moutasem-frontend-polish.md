# TRENEDU frontend polish

The redesign started from `bd26e9b` on `moutasem`. The working tree was clean. A fetch confirmed that the branch already contained `origin/main` at `45da38d`. The baseline included the integrated Laravel payment and reporting work. [Previous integration report](moutasem-main-integration.md)

## Audit and design decisions

The public, dashboard, and lesson styles loaded different font definitions and used different versions of the same palette. Public search, categories, instructor roster, and course performance nested main landmarks. Catalog cards skipped a heading level, the dashboard date link's accessible name omitted its visible date, and the video fallback text had insufficient contrast. The baseline capture reproduced the last three issues. The Figma file required access during review, so the design uses the recorded TRENEDU palette and typography. It preserves the approved navigation dimensions and course-player proportions where those values were documented. [Measured Figma handoff](frontend-figma-reference.md)

The public hero reuses the existing photography asset and course and instructor cards continue to use live content. Shared foundations now define ivory, warm sand, burgundy, semantic colors, local Manrope and Space Grotesk, elevation, radii, and motion timings. Forms, error feedback, loading skeletons, payment tables, dashboards, and course panels use those foundations. The student workspace and Instructor Studio link to existing pages. The frontend still uses the transaction register as the admin landing screen.

## Motion and interaction

| Change | Behavior |
| --- | --- |
| Controls and cards | 150 ms press and color feedback and 210 ms card transitions. Hover lift applies only to hover-capable devices with motion enabled. |
| Layout and marketing | 320 ms page, hero, dashboard, and selected state entrances. Public sections progressively enhance to viewport-driven reveals where CSS scroll animations are supported. |
| Navigation | Mobile public and student disclosures animate on entry. Browsers supporting discrete display transitions and inert CSS also animate close while closed links leave the tab order. Escape returns focus to the toggle. |
| Dialog and feedback | Native modal focus, a Cancel default for confirmations, 210 ms dialog entry, shared skeleton colors, inline alert feedback, and the existing Sonner toast animation. |
| Progress and accessibility | Short progress-fill entrance, visible keyboard focus, public and Studio skip links, and zero-duration CSS motion when reduced motion is requested. Native select menus keep their platform interaction. |

## Route review

| Role | Registered routes exercised |
| --- | --- |
| Guest | `/`, `/courses`, `/courses/search`, `/courses/:slug`, `/categories`, `/instructors`, `/instructors/:id`, `/login`, and the unknown-route fallback |
| Student | `/student`, `/student/dashboard`, `/student/profile`, `/student/course-materials`, `/student/course-progress`, `/student/course-recommendations`, `/student/courses/:courseId/lessons/:lessonId`, `/courses/:slug/checkout`, `/checkout/success`, `/checkout/cancel`, and `/student/payment-history` |
| Instructor | `/instructor`, `/instructor/enrolled-students`, `/instructor/course-performance`, `/instructor/analytics`, `/instructor/profile`, `/instructor/quizzes`, assessment detail, submissions index, scoped queue, and submission detail |
| Admin | `/admin/transactions` and `/admin/transactions/:orderId` |

Each registered route received a shared or page-specific visual change. Registration, a dedicated admin dashboard, and separate admin management pages were absent from the active React Router configuration. The redesign uses existing routes, Redux actions, session boundaries, and Laravel contracts.

## Changed files

- Foundations and shared UI live in `client/src/styles/{foundations,index}.css`, `components/shared/ui.jsx`, `components/shared/loading/Skeleton.jsx`, and `components/shared/confirmation/ConfirmationModal.jsx`.
- Shells and public pages changed in `layouts/Studio.jsx`, `layouts/public/PublicLayout.{jsx,css}`, `layouts/student/StudentLayout.{jsx,css}`, `pages/public/{Home,BrowseCategories,CourseSearchResults}.jsx`, `features/courses/CourseCard.jsx`, and `features/instructors/InstructorCard.jsx`.
- Student workspaces changed in `pages/StudentDashboard.css`, `components/student/StudentDashboard/DashboardHeader.jsx`, `pages/student/{CourseMaterials,CourseProgress}.jsx`, and `pages/student/lesson/LessonPage.css`.
- Instructor and payment surfaces changed in `pages/instructor/{EnrolledStudents,CoursePerformance}.{jsx,css}`, `components/instructor/EnrolledStudents/EnrollmentTable.jsx`, `components/instructor/CoursePerformance/CoursePerformanceReport.jsx`, and `features/payments/Payments.module.css`.
- The course player now loads from its own chunk via `client/src/app/router.jsx`. The same router change adds a main landmark to the fallback route.

## Evidence

| Screen | Desktop before → after | Mobile before → after |
| --- | --- | --- |
| Landing | [Before](evidence/moutasem-polish/before-home-1440.png) · [After](evidence/moutasem-polish/after-home-1440.png) | [Before](evidence/moutasem-polish/before-home-390.png) · [After](evidence/moutasem-polish/after-home-390.png) |
| Course catalog | [Before](evidence/moutasem-polish/before-catalog-1440.png) · [After](evidence/moutasem-polish/after-catalog-1440.png) | [Before](evidence/moutasem-polish/before-catalog-390.png) · [After](evidence/moutasem-polish/after-catalog-390.png) |
| Sign-in | [Before](evidence/moutasem-polish/before-login-1440.png) · [After](evidence/moutasem-polish/after-login-1440.png) | [Before](evidence/moutasem-polish/before-login-390.png) · [After](evidence/moutasem-polish/after-login-390.png) |
| Student dashboard | [Before](evidence/moutasem-polish/before-student-1440.png) · [After](evidence/moutasem-polish/after-student-1440.png) | [Before](evidence/moutasem-polish/before-student-390.png) · [After](evidence/moutasem-polish/after-student-390.png) |
| Lesson player | [Before](evidence/moutasem-polish/before-lesson-1440.png) · [After](evidence/moutasem-polish/after-lesson-1440.png) | [Before](evidence/moutasem-polish/before-lesson-390.png) · [After](evidence/moutasem-polish/after-lesson-390.png) |
| Instructor analytics | [Before](evidence/moutasem-polish/before-analytics-1440.png) · [After](evidence/moutasem-polish/after-analytics-1440.png) | [Before](evidence/moutasem-polish/before-analytics-390.png) · [After](evidence/moutasem-polish/after-analytics-390.png) |
| Admin register | [Before](evidence/moutasem-polish/before-transactions-1440.png) · [After](evidence/moutasem-polish/after-transactions-1440.png) | [Before](evidence/moutasem-polish/before-transactions-390.png) · [After](evidence/moutasem-polish/after-transactions-390.png) |
| Checkout | [Before](evidence/moutasem-polish/before-checkout-1440.png) · [After](evidence/moutasem-polish/after-checkout-1440.png) | [Before](evidence/moutasem-polish/before-checkout-390.png) · [After](evidence/moutasem-polish/after-checkout-390.png) |

## Verification

From `client/`, run `npm run lint`, `npm run build`, and `node --test tests/payment-session.test.mjs`. For browser checks, run Vite on `localhost:5173` and Laravel on `localhost:8000` with the existing MySQL demo data and Sanctum configuration.

- **Build and isolated tests.** Lint and build passed. The two repository session regressions and the 21 previously recovered and adapted Node checks passed. The isolated suite uses an Axios test adapter. The browser checks use Laravel.
- **Responsive and visual.** Edge loaded all 32 route examples at 360, 390, 768, 1024, 1280, and 1440 px. The audit found no page-level horizontal overflow and counted one main landmark per route. The six learner and instructor layout routes received a separate responsive recheck after the final styling pass.
- **Accessibility.** Axe returned zero violations in the 16 final scans of the representative screens at 390 and 1440 px. Keyboard checks covered the public skip link, both mobile disclosures, Escape and returned focus, reduced-motion suppression, and the student dialog using real lesson data. The mobile report scan identified two scroll panels that needed keyboard focus. The fix added named, focusable regions. The rerun reported zero violations and confirmed horizontal scrolling with the arrow key.
- **Live functional.** The main run passed 22 checks. Two guest checks timed out and both passed on a focused rerun. Coverage included catalog navigation, invalid sign-in, sign-in returning to Checkout, payment history, payment and enrollment return states, ownership and role denials, student account switching, admin filters and pagination recovery, instructor reports, and instructor and admin logout. One test aborted a real browser request before retrying against Laravel to verify the error state.
- **Performance.** The initial build entry fell from 663.07 kB to approximately 542 kB, an 18% reduction. The lesson chunk loads on demand, and the lesson uses the existing local fonts in place of a remote stylesheet. The 47 kB hero image reuses the project asset. Measurements are build sizes. Vite still emits its 500 kB entry-chunk warning. [Course player loading](frontend-lesson-route-loading.md)

## Open work

Hosted Stripe Checkout, payment capture, and webhook fulfillment require a configured sandbox. The browser checks covered pre-Stripe eligibility and quote display, plus read-only results for existing Laravel orders and enrollments. Backend report and admin contract gaps remain tracked in the prior integration report. Direct Figma comparison requires access to the source frames. [Prior integration and payment acceptance report](moutasem-main-integration.md)

## Local changesets

- `d407750` — shared visuals, component accessibility, interaction motion, and workspace styling.
- `85b2954` — deferred lesson route and route fallback landmark.
- `3d8ce27` — keyboard-scrollable course performance tables.
