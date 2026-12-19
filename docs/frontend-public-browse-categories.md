# Public Browse Categories

This is Sondos's third task on the workbook's **By Developer** sheet. The public route is `/categories` in `client/src/app/router.jsx`. The page, styles, and loader are in `client/src/pages/public/`. The list is in `client/src/components/public/BrowseCategories/CategoryList.jsx`. Comments identify the local navigation, category cards, and feedback for replacement with team shared components.

The public API exposes categories on published course records. The loader reads all pages of `GET /api/courses`, deduplicates categories by ID, and sorts them alphabetically. Categories without published courses are absent. Each category links to `/courses?category_id=<id>`, where the existing Browse Courses page sends that filter to Laravel alongside any price filter.

## Manual test cases

With the seeded Laravel API at `http://localhost:8000`, run `npm.cmd run dev` from `client` and open [Browse Categories](http://localhost:5173/categories) in a private window.

| Case | Expected result |
| --- | --- |
| Load as a guest | **Databases** and **Web Development** appear once each in alphabetical order. |
| Select **Databases** | The catalog shows **Practical MySQL for Laravel**. The **Free** price filter produces an empty result. |
| Go back and select **Web Development** | The catalog shows **Laravel API Foundations** and **React and Sanctum Integration**. |
| Select **Clear category filter** | All three published demo courses appear. |
| Block `/api/courses` and reload the categories page, then remove the block and select **Try again** | The error clears and the category list returns. |
| Try a catalog with zero published courses | The page displays the empty-state message. |

## Verification

ESLint, Vite production build, and git diff --check passed. Edge used the existing seeded Laravel instance. A browser test forced one course per API page and verified deduplication across all three responses. The empty response and connection failure were simulated. The page fit a 390-pixel viewport.
