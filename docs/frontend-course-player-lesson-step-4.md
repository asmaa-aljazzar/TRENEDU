# Course Player loading layout

The shared [Skeleton.jsx](../client/src/components/shared/loading/Skeleton.jsx) wraps `react-loading-skeleton` while preserving the existing width, height, and border radius props. [LessonPageSkeleton.jsx](../client/src/pages/student/lesson/LessonPageSkeleton.jsx) renders title, video, curriculum, and reading placeholders. It uses the existing responsive player row and keeps the loading announcement available to screen readers.

[LessonPage.jsx](../client/src/pages/student/lesson/LessonPage.jsx) renders the new component while the lesson request is pending. The production build passed. ESLint reported one unused direct `Skeleton` import in that file. Remove that import and keep the `LessonPageSkeleton` import.

Browser preview is pending. Slow the network in DevTools and reload a lesson at desktop and mobile widths to verify the loading layout.
