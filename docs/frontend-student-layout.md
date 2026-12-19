# Student layout and navigation

[StudentLayout.jsx](../client/src/layouts/student/StudentLayout.jsx) wraps the Course Player through the existing student route. [StudentLayout.css](../client/src/layouts/student/StudentLayout.css) uses a 236px desktop sidebar and a collapsible mobile menu. React state controls the menu, and selecting a link closes it.

The previous sidebar entries had no destinations. The sidebar now links to **Explore** at `/` and **Browse courses** at `/courses`. Overview, My learning, Practice quiz, and Recommendations can be added once their student routes are registered. The lesson URL is unchanged.

Lint and the production build passed, with the existing bundle-size warning. Browser interaction was not exercised during this fix.
