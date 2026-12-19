# Public Course Details

This is Sondos's fifth task on the **By Developer** sheet. The public `/courses/:slug` route in `client/src/app/router.jsx` loads `GET /api/courses/{slug}` through the shared Axios client. The page and loader are under `client/src/pages/public/`. The details component is `client/src/components/public/CourseDetails/CourseOverview.jsx`. JSX comments mark the navigation, header and metadata, status feedback, and optional video for future shared components.

The catalog card title links to the details route. **Back to courses** restores the previous catalog filters and page when opened from a card. A directly opened URL links back to the unfiltered catalog. The page displays the public description, course price, and available metadata. An introduction link appears only when the API supplies a valid YouTube video ID. Checkout and enrollment are outside this page.

## Manual test cases

Run `npm run dev` from `client` with the seeded Laravel API on port 8000. Use a private browser window to verify guest access.

| Case | Expected result |
| --- | --- |
| In Browse Courses, select **Free** and open **Laravel API Foundations** | The details URL uses `demo-laravel-api-foundations`. The real description, free price, category, and instructor are visible. |
| Select **Back to courses** | The **Free** filter is still selected. |
| Open `/courses/demo-react-and-sanctum-integration` directly and refresh | The course details render at the same URL, showing `49.00 USD`. |
| Open `/courses/course-does-not-exist`, `/courses/demo-testing-laravel-policies`, or `/courses/demo-legacy-api-workshop` | Laravel returns 404 for the missing, draft, and archived courses, and the page shows **Course not found**. |
| Block a published course's detail request, restore it, then select **Try again** | The error clears and the details load. |
| Open a course without an introduction video | No video link appears. A valid video ID, when present, adds a YouTube introduction link. |

## Verification

ESLint, Vite production build, and git diff --check passed. Edge verified the seeded free and paid details, direct navigation and refresh, restored catalog filters, missing and unpublished 404 results, and layout at 390 pixels. A blocked request exercised retry. The video-present case used a simulated video ID because the seeded courses have no videos.
