# Public Browse Courses

This is Sondos's fourth task on the **By Developer** sheet. The existing public `/courses` route now loads data through `client/src/pages/student/loadBrowseCourses.js` using `GET /api/courses`. The page remains in `client/src/pages/student/ShowAllCourses.jsx`, with its course card in `client/src/components/student/ShowAllCourses/CourseCard.jsx`. Placeholder comments mark the local navigation, filters, feedback, cards, and pagination for future shared components.

The public catalog displays nine courses per page. Category, price, level, sort, and page are URL parameters. Changing a filter returns to page one, and clearing the category preserves the other filters. The card titles are plain text while Public Course Details is a separate assignment.

## Manual test cases

Start the seeded Laravel API on port 8000 and run `npm run dev` from `client`. Open [Browse Courses](http://localhost:5173/courses) in a private window.

| Case | Expected result |
| --- | --- |
| Open the catalog as a guest | Three published demo courses appear. Draft, rejected, pending, and archived courses stay out of the catalog. |
| Select **Paid** and **Price: low to high** | Practical MySQL for Laravel appears before React and Sanctum Integration. Selecting high to low reverses the order. |
| Refresh with the above controls selected | The URL restores the price filter and sort. |
| Select **Beginner** with **Paid**, then switch to **Free** | The first view is empty. Free shows only Laravel API Foundations. |
| Browse categories and select **Databases**, then clear the category filter | Practical MySQL for Laravel appears on its own. Clearing the category restores all three courses if no other filters are active. |
| Browse a catalog with more than nine matching results | Next and Previous load the corresponding server pages. Changing filters resets to page one. |
| Block the catalog API request, reload, then unblock it and select **Try again** | The error clears and the results return. |

## Verification

ESLint, Vite production build, and git diff --check passed. Edge exercised the guest catalog, seeded results, filters and sorting, refresh, category navigation, and mobile width against the isolated Laravel API. Pagination was exercised by requesting one seeded course per response. Request failure was simulated and retry restored the live results.
