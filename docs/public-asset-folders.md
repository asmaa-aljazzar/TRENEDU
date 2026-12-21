# Public asset folders

Organized files previously at the root of `client/public` and separated the mixed `student-dashboard` directory by purpose:

- `client/public/landing/`: landing photographs, hero video, and its poster.
- `client/public/brand/`: favicon and shared SVG icons.
- `client/public/course-images/`: photography, filmmaking, editing, and color photographs used across role pages.
- `client/public/fonts/`: Manrope and Space Grotesk web fonts and their license files.
- `client/public/auth/`: authentication photograph.

Updated the fixed asset paths in `client/src/pages/public/Home.jsx`, `client/src/pages/admin/adminDashboardStyles.js`, `client/src/pages/instructor/instructorAnalyticsStyles.js`, and `client/src/styles/foundations.css`. `client/index.html` now links to the favicon in `brand/`. The route structure and API are unchanged.

Verification: `npm run lint` and `npm run build` passed from `client`. HEAD requests to the running Vite server returned HTTP 200 with the expected MIME types for the hero video, poster, two course images, font, and favicon. The build still reports its existing large-chunk warning. An unrelated unstaged deletion of `client/src/assets/.gitkeep` was left untouched.
