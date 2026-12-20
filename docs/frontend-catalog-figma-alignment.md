# Course catalog Figma alignment

The shared catalog at `/courses` and `/student/browse` follows the desktop and mobile Course catalog frames from the project Figma export. The padded filter panel is replaced by a horizontal toolbar on desktop and a compact two-column layout on mobile. Catalog cards use edge-to-edge covers, square borders, the course price, and live lesson counts. The page also links learners to the existing recommendations route.

Search submits from its field and matches course titles, descriptions, disciplines, and instructors. Discipline, level, price, and sort selections apply immediately and reset pagination. Clear filters resets the URL. The new public `GET /api/categories` endpoint lists disciplines that have published courses. Catalog metadata uses the existing lesson relationship for the count.

Verified against the local Laravel API in Chromium at 1280px and 390px. The checks covered cover images, lesson counts, discipline and price filters, instructor search, empty results, sorting, pagination, course links, and recommendations in the signed-in student workspace. Targeted ESLint, nine Laravel tests, and the production build passed. Vite reported a bundle-size warning.
