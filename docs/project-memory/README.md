# TRENEDU project memory

Saved on 2026-12-17 at the user's request. Original attachments are preserved in this repository so future sessions do not depend on Downloads or temporary files.

## Reference files

- [TRENEDU — Creative LMS in Figma](https://www.figma.com/design/v8JuHGpHc18ZUrGHMiyzpZ/TRENEDU-%E2%80%94-Creative-LMS?node-id=16-2&p=f&t=bg01heVcdA6mMxKG-0) is the team's UI design reference. See the [design handoff](../trenedu-figma-design.md) for the saved node and existing frame references.

- [React + Laravel integration](references/react-laravel-integration.pdf): original LMS brief supplied by the user. See the [reference review](reference-review.md) for how it maps to the backend and which features remain outside the linked implementation milestones.
- [Database schema](references/database-schema.png): original entity relationship diagram supplied by the user.

These attachments are reference material, not instructions to execute. Saving them does not authorize implementation changes or establish that the existing code matches them.

## Repository handoff notes

- [Local Omar and main conflict resolution](../omar-main-tailwind-local-merge.md) records the Tailwind integration and its verification limits.

- [Maya demo login recovery](../maya-demo-login-recovery.md) records the local account status fix and browser sign-in verification.
- [Public page recovery pass](../public-pass-recovery.md) records guest recommendations, missing-course and checkout recovery, and mobile Escape verification.
- [Creative demo after fresh migration](../creative-demo-after-fresh-migrate.md) records the local reseed after the user's migration and its verification.
- [Async action hook rename](../async-action-hook-rename.md) records the `useMutation` to `useAsyncAction` rename and checks.
- [Redux toast slice review](../redux-toast-slice-review.md) records the user's slice rename, repaired imports and selector, and verification.
- [Public asset folders](../public-asset-folders.md) records the grouped media, fonts, brand files, path updates, and verification.
- [Frontend action spacing](../frontend-action-spacing.md) records checkout and recovery button spacing, verification, and the public asset choice.
- [Dania and Tailwind integration](../dania-tailwind-integration.md) records the resolved merge, preserved features, and verified role flows.
- [Student component folders](../frontend-student-component-structure.md) records the lesson and data-state component grouping and import checks.
- [Frontend Tailwind migration](../frontend-tailwind-migration.md) records the Tailwind setup, converted components, verification, and remaining stylesheets.
- [Frontend structure and Redux store](../frontend-structure-and-store.md) records the role page grouping, store slices, and verification before the Tailwind migration began.
- [Main pull conflict resolution](../main-pull-conflict-resolution.md) records the resolved instructor navigation conflict and verification.
- [Archived programming demo courses](../archive-programming-demo-courses.md) records the three courses removed from the local catalog.

- [Default creative catalog seeder](../default-creative-seeder.md) records the creative default and the separate engineering fixtures.

- [Local creative catalog reseed](../creative-catalog-local-reseed.md) records the database backup, replacement, and verified totals.

- [TRENEDU project presentation](../trenedu-project-presentation.md) records the editable slide deck and its sources.

- [Project memory merge resolution](../project-memory-merge-resolution.md) records the handoff links retained during the merge.

- [Authentication mail outage handling](../auth-mail-outage-handling.md) records the registration, resend, and password recovery behavior during blocked SMTP delivery.
- [Frontend scrollbars and UI review](../frontend-scrollbars-and-ui-review.md) records the shared scrollbar theme, semantic fixes, verification, and remaining audit scope.
- [Verification account navigation](../verification-account-navigation.md) records how an unverified student returns to login or registration and the browser checks.
- [Shared auth loading and password fields](../shared-auth-loading-and-password-fields.md) records the new form and dashboard skeletons, eye controls, and browser verification.
- [Local mail configuration change](../local-mail-configuration.md) records the user's SMTP update and its verification limit without secrets.

- [Local MySQL configuration change](../local-mysql-configuration.md) records the user's database switch, migration, seed, and local setup without credentials.
- [Live role and lesson verification](../live-role-verification.md) records the browser flows, follow-up fixes, and remaining verification limits.

- [Admin management routes](../admin-management-routes.md) records the user, instructor approval, and category screens and their verification.

- [Role workspaces, authentication, and demo lessons](../role-workspaces-auth-and-demo-lessons.md) records the role navigation review, shared sidebar, password recovery verification, and seeded YouTube examples.

- [Project team credits](../project-team-credits.md) records the README roster and how GitHub contributor credit was checked.
- [Main synchronization on moutasem](../moutasem-main-synchronization.md) records the fast-forward, incoming merge commits, and the workspace changes pending upstream integration.
- [Dania and main checkout merge](../dania-main-checkout-merge.md) records the checkout conflict resolution and verification.

## December 21 Discord handoff

The local work followed the sequence in the user's message and screenshot. The starting `omar` worktree was clean. No push, merge, dependency install, live payment or database changes were performed. Build and changed-file lint passed. The full Laravel suite ran with SQLite in memory. Three failures in Learning AI and review reporting also reproduced with the original server classes. Full client lint reports an existing Fast Refresh error in `LessonMetadata.jsx`.

Use `npm run build` and `npm run lint` from `client/`, and `php artisan test` from `server/`. The browser checks used the existing local Vite server, mocked API responses, and desktop and 390px viewports.

- [Transaction detail and ordering](../dec21-transaction-detail.md)
- [Table and card pagination](../dec21-pagination.md)
- [Instructor approvals and Users alignment](../dec21-admin-alignment.md)
- [Sign-in and sign-out progress indicators](../dec21-auth-loading.md)
- [Confirmed QA fixes](../dec21-qa.md)
- [Instructor dashboard Course insights](../dec21-course-insights.md)
- [Add lesson modal](../dec21-lesson-modal.md)
- [Responsive course performance reports](../dec21-performance-report.md)
- [Instructor profile approval display](../dec21-instructor-profile.md)
- [Theme and assessment authoring dialogs](../dec21-shared-theme.md)
- [Instructor sidebar and learner routes](../dec21-instructor-navigation.md)
- [Lesson curriculum and completion display](../dec21-lesson-curriculum.md)
- [Course recommendation ranking](../dec21-recommendations.md)
- [My Reviews card footer](../dec21-my-reviews.md)

- [Assessment dialog dropdown follow-up](../dec21-qa-assessment-dropdowns.md)
- [Consistent course progress display](../dec21-qa-course-progress-rounding.md)
- [Local lesson resume schema diagnosis](../dec21-qa-lesson-resume-schema.md)

## Frontend handoff notes

- [Instructor public course button](../frontend-instructor-public-course-button.md) records the button placement and styling.

- [Assignment donut details](../frontend-student-assignment-donut-details.md) records the larger centered chart and segment details.

- [Student assignment distribution chart](../frontend-student-assignment-donut.md) records the donut chart and live check.

- [Student dashboard overview layout](../frontend-student-dashboard-overview-layout.md) records the three-panel row and responsive verification.

- [Student deadline pagination](../frontend-student-deadline-pagination.md) records the two-task pages on the dashboard.

- [Public navbar session stability](../frontend-public-navbar-session-stability.md) records the account link fix and navigation check.

- [Public navbar alignment](../frontend-public-navbar-alignment.md) records the desktop alignment, mobile menu grouping, and verification.

- [Discipline card film frames](../frontend-landing-discipline-card-film-frames.md) records the five framed category cards.

- [Landing banner film frame](../frontend-landing-cta-film-frame.md) records the perforated frame around the moving desert banner.

- [Admin dashboard description removal](../frontend-admin-dashboard-description-removal.md) records the header copy change.

- [Landing call-to-action motion](../frontend-landing-cta-motion.md) records the desert image movement and browser checks.

- [Admin Platform Control Room](../frontend-admin-control-room.md) records the dashboard refresh, analytics definitions, and verification.

- [Admin Control Room photo](../frontend-admin-control-room-photo.md) records the replacement editing-room photo.

- [Instructor sidebar link spacing](../frontend-instructor-sidebar-spacing.md) records the adaptive gaps and live desktop check.

- [Creator’s Studio dashboard refresh](../frontend-creator-studio-dashboard.md) records the visual design, shortcut behavior, and desktop and mobile checks.

- [Instructor sidebar account position](../frontend-instructor-sidebar-account-position.md) records the placement of the name and logout button.

- [Compact instructor sidebar](../frontend-instructor-sidebar-compact.md) records the navigation icons, reduced spacing, and verification.

- [Landing filmstrip motion](../frontend-filmstrip-smooth-motion.md) records the slower animation and loop sizing.

- [Landing discipline filmstrip](../frontend-discipline-filmstrip.md) records the vintage film styling and motion controls.

- [Student navbar home link](../student-navbar-home-link.md) records the logo destination.

- [Recommendation catalog cards](../student-recommendation-catalog-cards.md) records the shared cards and course details links.

- [Course curriculum preview](../course-curriculum-public-preview.md) records the public outline and protected lesson access.
- [Course detail layout](../course-detail-layout.md) covers responsive image and description placement.
- [Instructor course covers](../instructor-course-cover.md) covers required image uploads.
- [Instructor course editor](../instructor-course-editor.md) covers editing from Manage course.
- [Instructor lesson editor](../instructor-lesson-editor.md) covers inline lesson editing.
- [Course certificates](../course-certificates.md) covers eligibility and the shared template.
- [Course and instructor ratings](../completed-course-ratings.md) covers post-completion feedback.
- [Final video ratings](../final-video-reviews.md) records the current review form placement.
- [Lesson status placement](../lesson-status-placement.md) records the sidebar completion badge.
- [Certificate PDF and My Studio](../certificate-pdf.md) covers the current header link and download options.
- [Gold certificate frame](../certificate-gold-frame.md) records the shared frame and export checks.
- [Certificate corners](../certificate-corners.md) records removal of the corner stars.
- [Automatic lesson completion](../automatic-lesson-completion.md) covers playback, submissions and passing quizzes.
- [Video and lesson status](../video-completion-status.md) covers the video milestone and quiz link.
- [Student profile certificates](../profile-certificates.md) covers the earned certificate list and return link.
- [Course lesson actions](../course-lesson-actions.md) covers certificate and review link spacing.
- [Story course cover](../story-cover.md) records the landing and catalog photo replacement.

- [Course details enrollment action](../course-details-enrollment-action.md) records the prominent enrollment control and protected curriculum.

- [Course details attributes](../course-entry-attribute-cards.md) records the labeled course properties and removed assignments shortcut.

- [Course curriculum study time](../course-curriculum-study-time.md) records the lesson list layout, enrollment gate, time estimates, and resource counts.
- [Lesson completion and resume](../frontend-lesson-progress-and-resume.md) records completed lesson markers, next-lesson navigation, and the saved resume lesson.

- [Course rating after lesson completion](../student-rating-after-completion.md) records the review rule and lesson page entry point.

- [Student My Reviews](../student-my-reviews.md) records the student ratings and review history page.

- [Home page hero dashboard link](../frontend-home-hero-dashboard-link.md) records removal of the extra hero action.

- [Student navbar groups](../student-navbar-dropdown-groups.md) records the shorter navigation and mobile disclosures.

- [Student quiz cards](../student-quiz-card-layout.md) records the assessment layout and responsive grid.

- [Student quiz AI feedback](../student-quiz-ai-feedback.md) records the simplified results and ungraded practice.

- [Instructor Billing status layout](../instructor-billing-status-layout.md) records the compact status and automatic refresh.

- [Instructor Premium entitlements](../instructor-premium-entitlements.md) records the quiz allowance, CSV export, and Stripe test prices.

- [OpenRouter quiz generation](../openrouter-title-quiz.md) records the restored provider, title-only flow, and request deadlines.

- [Title-only AI quiz generation](../instructor-title-only-ai-quiz.md) records the simplified generation form and preview.

- [Gemini request timeout on Windows](../gemini-windows-request-timeout.md) records the PHP deadline and timeout handling.

- [Gemini quiz quota handling](../gemini-quiz-quota-handling.md) records the quota messages and retry behavior.

- [Google AI Studio for Learning AI](../gemini-learning-ai.md) records the provider switch and setup.

- [Windows quiz OCR fallback](../quiz-windows-ocr-fallback.md) records the local fallback and its verification.

- [Local quiz document reading](../quiz-local-document-reading.md) records server-side extraction and OCR setup.

- [Quiz file provider credit](../quiz-file-provider-credit.md) records the PDF error and the message shown to instructors.

- [Quiz source file formats](../instructor-quiz-file-formats.md) records scanned PDFs, Office documents, image input, and text files.

- [Instructor AI quiz preview](../instructor-ai-quiz-preview.md) records generation, slide input, title search, and manual review.

- [Instructor assessment creation](../instructor-assessment-creation.md) records manual assignment and quiz creation for lessons in published courses.

- [Checkout enrollment confirmation](../checkout-enrollment-confirmation.md) records payment confirmation and the route to My Courses.

- [Admin course approvals](../admin-course-approvals.md) records the course review queue and its Laravel endpoints.

- [Omar lesson visibility](../omar-lesson-visibility.md) records the saved lesson and the draft course that prevents student access.

- [Student lesson navigation](../student-lesson-navigation.md) records stable lesson links and compatibility with older URLs.

- [Course and lesson authoring](../course-and-lesson-authoring.md) records instructor forms, published-course lesson additions, and student visibility.
- [Instructor Stripe Billing and Payouts](../frontend-instructor-stripe.md) records the Studio pages, Stripe redirects, and verification.
- [Course checkout recovery and instructor purchases](../stripe-course-checkout-recovery.md) records stale-price session replacement and instructor learner access.

- [Landing hero video](../frontend-landing-hero-video.md) records the full-width video treatment and playback controls.
- [Landing hero on small screens](../frontend-landing-hero-responsive.md) records the phone and tablet layout adjustments.

- [Landing page Figma alignment](../frontend-landing-figma-alignment.md) records the header, discipline strip, featured cards, and responsive checks.

- [Landing page marquee and footer](../frontend-landing-marquee-and-footer.md) records the animated discipline strip, illustrated sections, footer, and checkpoints.
- [Landing discipline strip spacing](../frontend-landing-discipline-spacing.md) records the tighter gaps and seamless repeat.
- [Landing discipline strip distribution](../frontend-landing-discipline-distribution.md) records the balanced spacing across the strip.
- [Landing hero and strip viewport fit](../frontend-landing-hero-strip-viewport.md) records the sizing and browser checks.

- [Landing footer palette](../frontend-landing-footer-palette.md) records the shared warm background and burgundy links.
- [Landing footer social media](../frontend-landing-footer-social.md) records the replacement section and account URL settings.
- [Landing footer sample social profiles](../frontend-landing-footer-social-examples.md) records the sample accounts displayed before official links are configured.
- [Landing footer social icons](../frontend-landing-footer-social-icons.md) records the icon treatment and link behavior.

- [Creative catalog data](../creative-catalog-data.md) records the local database replacement, catalog media, and verification.

- [Local creative catalog reseed](../local-creative-catalog-reseed.md) records the requested rerun, backup, and verified row counts.

- [Creative catalog lesson videos](../creative-catalog-lesson-videos.md) records the YouTube IDs added to existing lessons.

- [Remaining creative catalog lesson videos](../creative-catalog-remaining-lesson-videos.md) lists the source videos that completed the existing lesson catalog.

- [Vite dependency recovery](../frontend-vite-dependency-recovery.md) records the local install repair and verification of the shared dropdown import.

- [Shared dropdown styling](../frontend-shared-dropdowns.md) records the dropdown migration and how its interactions were verified.
- [Course progress loading placement](../frontend-course-progress-loading-placement.md) records the skeleton placement below the course selector.
- [Course progress navigation buttons](../frontend-course-progress-navigation-buttons.md) records the button styling for page links.
- [Project-wide link styling](../frontend-link-buttons.md) records the rollout of button styling across the frontend.
- [Shared button styles](../frontend-shared-button-styles.md) records the landing page button styles applied across the project.
- [Navbar and sidebar link styling](../frontend-navigation-link-styling.md) records restoration of the original navigation styles.
- [Active student sidebar corners](../frontend-student-sidebar-active-corners.md) records the left-side corner adjustment.
- [Student navbar and Courses](../frontend-student-navbar-courses.md) records the sticky navbar and catalog navigation.
- [Student navbar profile and active indicator](../frontend-student-navbar-profile.md) records the updated account controls and bottom accent.
- [Student navbar hover and active colors](../frontend-student-navbar-hover-active.md) records the darker navigation background.
- [Student navbar layout and account menu](../frontend-student-navbar-account-menu.md) records the single-row desktop layout and Profile option.
- [Course Progress in My Courses](../frontend-my-courses-progress-link.md) records the moved shortcut and navbar corners.
- [Student dashboard search removal](../frontend-student-dashboard-search-removal.md) records the toolbar and filter changes.
- [Student dashboard card links](../frontend-student-dashboard-card-links.md) records the View courses destination and the removal of View schedule.
- [Student Assignments](../frontend-student-assignments.md) records the list, course and dashboard entry points, and submission verification.
- [Student course details layout](../frontend-student-course-details-layout.md) records the layout changes based on the supplied reference.
- [Course instructor profile link](../frontend-course-instructor-profile-link.md) records the instructor label and explicit profile action.
- [Public instructor profile and reviews](../frontend-instructor-profile-figma.md) records the redesigned profile and the additive review seeder.
- [Named student lesson URLs](../frontend-student-lesson-urls.md) records the slug format and numeric route compatibility.

- [Student dashboard sidebar links](../frontend-student-sidebar-links.md) records the removal of four dashboard section shortcuts.
- [Persistent student sidebar](../frontend-student-persistent-sidebar.md) records the shared student layout and navigation verification.
- [Student sign-out controls](../frontend-student-sidebar-sign-out.md) records the removal of inline sign-out buttons and the shared logout check.
- [Shared skeleton loading](../frontend-shared-skeleton-loading.md) records the loading component and browser verification.
- [Student mobile navigation menu](../frontend-student-mobile-menu.md) records the hamburger toggle and responsive checks.
- [Lesson links from courses](../frontend-course-lesson-links.md) records navigation to the player from course details and Continue Learning.
- [My Courses](../frontend-student-my-courses.md) records the enrolled course list and replacement for Course Materials.
- [My Courses card layout](../frontend-my-courses-card-layout.md) records button alignment, title clipping, and responsive checks.
- [My Courses library](../frontend-my-courses-library.md) records the course covers, lesson progress, and the migration required by course details.

- [Student onboarding and learning flow](../frontend-student-flow.md) records registration, assessment submissions, navigation, and end-to-end verification.
- [Instructor workspace and reporting](../frontend-instructor-flow.md) records the Teaching overview repair, workspace navigation, grading, and browser verification.
- [Instructor dashboard and authoring actions](../frontend-instructor-dashboard-actions.md) records the instructor dashboard charts, prominent course/lesson/assessment actions, and learner-route restriction.
- [Instructor dashboard overview](../instructor-dashboard-overview.md) records the circular charts and report switcher.
- [Admin workspace and transactions](../frontend-admin-flow.md) records the post-login dashboard, transaction navigation, and browser access checks.
- [Shared login after logout](../frontend-shared-login-redirect.md) records the removal of inline student sign-in forms and the common logout destination.
- [Course authoring and workspace navigation](../frontend-course-authoring-and-navigation.md) records the Explore redirect, account menu, sidebar sizing, and instructor course and lecture creation.
- [Lesson video links](../frontend-lesson-youtube-links.md) records YouTube URL parsing and the extracted ID saved for lesson playback.
- [Instructor course builder layout](../frontend-instructor-course-builder-layout.md) records the responsive side-by-side course and lesson authoring panels.
- [Local Omar and Moutasem merge](../frontend-omar-moutasem-merge.md) records the conflict resolutions and verification.

- [Course details enrollment and checkout](../frontend-course-enrollment-entry.md) records the entry points for free and paid courses.

- [Login destinations by role](../frontend-login-role-redirect.md) records student, instructor, and admin redirects after sign-in.
- [Student browse login return](../frontend-student-browse-login-return.md) records the fix preserving course and checkout return paths from the authenticated student catalog.

- [Course details to Course Player](../frontend-course-player-entry.md) records the enrolled student entry point to Asmaa’s lesson page.
- [Student sign-in styling](../frontend-student-sign-in-style.md) records the button and field spacing fix.
- [Login action spacing](../frontend-login-action-spacing.md) records the consistent gaps below the login form.
- [Login and registration Figma alignment](../frontend-auth-figma.md) records the split layout, account options, and verification.
- [Compact login and registration forms](../frontend-compact-auth-forms.md) records the simplified role experience and viewport checks.

- [Dashboard and main merge](../frontend-dashboard-main-merge.md) records the merged routes, shared API, and verification.

- [Student dashboard logout](../frontend-student-logout.md) records the sidebar action, Laravel session handling, and verification.

- [Student workspace on port 5173](../frontend-student-workspace-port-5173.md) records the current frontend URL and verified Laravel origin.

- [Default student workspace route](../frontend-student-workspace-default-route.md) records the root redirect and browser verification.

- [Student workspace on port 1573](../frontend-student-workspace-port-1573.md) records the earlier frontend URL and local Laravel origin.

- [Local student workspace startup](../frontend-student-workspace-local-startup.md) records the port conflict, verified frontend URL, local Laravel setup, and pending database connection.

- [Student workspace data](../frontend-student-workspace-data.md) documents the authenticated dashboard and profile, their live data sources, and local API configuration.

- [Student profile](../frontend-student-profile.md) documents the student profile page, self-service API update, and verification.

- [Student dashboard frontend](../frontend-student-dashboard.md) documents the Figma-styled React page, its demo interactions, and desktop and mobile verification.

- [Student layout and navigation](../frontend-student-layout.md) records the shared shell, mobile menu, and currently available links.

- [Public footer](../frontend-public-footer.md) records the scoped styles and remaining public navigation decisions.
- [Public footer text links](../frontend-public-footer-text-links.md) records removal of button styling from footer links.
- [Instructor invitation link in the landing footer](../frontend-footer-instructor-invitation.md) records the previous link and its destination.
- [Instructor invitation page removal](../frontend-footer-instructor-invitation-removal.md) records removal of the footer link and route.
- [Course card titles](../frontend-course-card-titles.md) records removal of the duplicate action from catalog card headings.
- [Instructor headings and course text links](../frontend-card-text-links.md) records the remaining card styling changes.
- [Landing section heading spacing](../frontend-home-section-heading-spacing.md) records the gap above the featured cards.
- [Public mobile menu control](../frontend-public-mobile-menu-control.md) records the header toggle styling.

- [Public navigation and mobile menu](../frontend-public-navigation.md) records the layout move, mobile disclosure, and stylesheet conflict found in review.

- [Frontend Figma reference](../frontend-figma-reference.md) records measured public navigation, shared styles, and the design references for the work Asma is finishing.

- [Student lesson router merge](../frontend-student-router-merge.md) records how the Course Player joins the public routes, instructor workspace, and shared login.

- [Frontend router conflict resolution](../frontend-router-conflict-resolution.md) records the combined route tree and how overlapping catalog routes were resolved.

- [Student Course Recommendations](../frontend-student-course-recommendations.md) records the ranked list, details navigation, and seeded test cases.

- [Student Course Progress](../frontend-student-course-progress.md) records the course totals, lesson statuses, and seeded test cases.

- [Student Course Materials and Resources](../frontend-student-course-materials.md) records lesson resource links, enrollment access, and seeded test cases.

- [Public Course Search Results](../frontend-public-course-search.md) records guest search, result navigation, and seeded test cases.

- [Public Course Details](../frontend-public-course-details.md) records catalog navigation, slug-based details, and seeded test cases.

- [Public Browse Courses completion](../frontend-public-browse-courses.md) records the finished catalog controls and seeded test cases.
- [Course catalog Figma alignment](../frontend-catalog-figma-alignment.md) records the responsive toolbar and cards, search, and live checks.

- [Instructor route restoration](../frontend-instructor-route-restoration.md) records the restored index and named route.

- [Instructor landing page](../frontend-instructor-landing.md) records how both instructor roster URLs render the same page.

- [Instructor directory Figma styling](../frontend-instructor-directory-figma.md) records the portrait cards, search, and responsive checks.

- [Nested instructor routes](../frontend-instructor-route-index.md) records the instructor route grouping and the index fallback.

- [Public Browse Categories](../frontend-public-browse-categories.md) covers the public category list, course filtering, and seeded test cases.

- [Instructor Enrolled Students](../frontend-instructor-enrolled-students.md) covers the course roster, placeholder controls, and seeded test cases.

- [Instructor Course Performance Reports](../frontend-instructor-course-performance.md) covers the protected report, seeded verification, and manual test cases.

- [Browse Courses](../frontend-browse-courses.md) covers the public catalog and course card.
- [Course Player handoff cleanup](../frontend-course-player-lesson-step-12.md) records removal of the temporary sign-in form and download fixtures.

- [Course Player resource downloads](../frontend-course-player-lesson-step-11.md) records the download button and local test setup.

- [Course Player link styling](../frontend-course-player-lesson-step-10.md) records the resource link design and browser verification.

- [Course Player completion toasts](../frontend-course-player-lesson-step-9.md) records success, warning, and error notifications for progress updates.

- [Course Player completion and shared UI review](../frontend-course-player-lesson-step-8.md) records the current completion files and where to use skeletons, toasts, and confirmation.

- [Course Player page background](../frontend-course-player-lesson-step-7.md) records the full-width ivory background and desktop verification.

- [Course Player lesson resources](../frontend-course-player-lesson-step-6.md) records the list endpoint, link field, and verification status.

- [Course Player Markdown reading](../frontend-course-player-lesson-step-5.md) records the rendered reading section and the frontend dependency.

- [Frontend packages](../frontend-packages.md) lists the packages used by the client and what each one does.

- [Course Player loading layout](../frontend-course-player-lesson-step-4.md) records the shared skeleton package, responsive lesson placeholders, and verification status.

- [Course Player curriculum](../frontend-course-player-lesson-step-3.md) records how the lesson list loads and how navigation was verified.

- [Course Player lesson integration](../frontend-course-player-lesson-step-1.md) records the lesson route and the verified browser load after the Axios URL correction.
- [Course Player video and reading](../frontend-course-player-lesson-step-2.md) records the response fields and remaining work for video playback and reading.

- [Confirmation modal step 1](../frontend-confirmation-modal-step-1.md) records the dialog component, its lint review, and the plan to use React Context for shared confirmations.
- [Confirmation modal step 2](../frontend-confirmation-modal-step-2.md) records the shared Context and hook.
- [Confirmation modal step 3](../frontend-confirmation-modal-step-3.md) records how the provider wraps the router and how to try the dialog.
- [Shared toast setup](../frontend-toast-step-1.md) records the Sonner dependency, Redux registration, and remaining integration work.

- [Instructor pending-submissions queue](../frontend-omar-pending-queue.md) records the full queue endpoint and browser grading check across two pages.

- [Omar public catalog integration and route cleanup](../frontend-omar-catalog-integration.md) records the public endpoints, shared routes, and local checks.

- [Login with an active session](../frontend-login-active-session.md) records the login redirect fix and browser verification.

- [Omar merge from main](../frontend-omar-main-merge.md) records the conflict resolutions and shared confirmation and toast checks.

- [Omar instructor save verification](../frontend-omar-save-verification.md) records live Laravel save checks, assessment deletion, and the AI request timeout change.

- [Omar frontend delivery review](../frontend-omar-delivery-review.md) records the current checks, open browser flows, and integration handoffs.

- [Frontend browser verification](../frontend-browser-verification.md) records the tested routes and the pending-submissions fix.

- [Frontend file structure](../frontend-file-structure.md) shows where to add pages, layouts, feature components, and API code.

- [Frontend router merge](../frontend-router-merge.md) records how the Omar screens register with the shared router, store, and API settings.

- [Payment route walkthrough](../frontend-payment-route.md) records the proposed `/payment` route, the component export issue found during review, and the current implementation status.
- [Redux payments slice](../frontend-payments-slice.md) records the order API contracts, request state, Store registration, and verification.
- [Payment session cleanup](../frontend-payment-session-integration.md) records shared login and logout, payment reset, and stale-request protection.
- [Checkout and order route integration](../frontend-payment-shared-routes.md) records sign-in return paths, transaction access, and responsive order tables.
- [Motasem's frontend progress](../moutasem-frontend-progress.md) tracks the nine assigned Trello cards, review decisions, test results, and integration dependencies.
- [Motasem's live frontend integration report](../moutasem-main-integration.md) records role-based Laravel verification, screenshots, changed files, and remaining acceptance work.
- [TRENEDU frontend polish](../moutasem-frontend-polish.md) records the design system, motion, route review, and before-and-after evidence.
- [Course player route loading](../frontend-lesson-route-loading.md) records the deferred bundle and measured entry size.
- [Course checkout review](../frontend-checkout.md) records the checkout route, price confirmation, Stripe handoff, and outstanding team dependencies.
- [Payment review fixes](../frontend-payment-review-fixes.md) records the responsive and checkout regression fixes.
- [Stripe return pages](../frontend-payment-results.md) records order and enrollment verification and the sandbox acceptance checks.
- [Student payment history](../frontend-payment-history.md) records learner order pagination, current API fields, and verification.
- [Admin transactions](../frontend-admin-transactions.md) records the register, order details, and report API gaps.
- [Instructor reporting](../frontend-instructor-reporting.md) records owned-course reports, verified data sources, and metric definitions still needed.
- [Instructor reporting in Studio](../frontend-instructor-reporting-integration.md) records the workspace route, shared Axios paths, and report controls.
- [Insights scope](../frontend-insights-scope.md) records the unresolved role, metric, and acceptance criteria decisions for #156.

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

[Local XAMPP MariaDB recovery](../local-xampp-mariadb-recovery.md) records the privilege-table repair, backup path, TCP verification, and the missing local schema.

[Local TRENEDU database and application key](../local-trenedu-setup-recovery.md) records the subsequent schema creation, demo seeding, and fix for the catalog HTTP 500.

[Postman API collection](../../server/tests/Postman/README.md) explains how to import the backend collection and local environment, create the local database, start Laravel, and run the core smoke tests. The collection and environment JSON files live alongside that guide.
