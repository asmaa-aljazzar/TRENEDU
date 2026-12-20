# Instructor directory Figma styling

Updated the public `/instructors` page in `client/src/pages/public/Directory.jsx` and `Directory.css`. The directory uses large portraits, square card borders, shared palette and typography, and explicit profile links. The shared `InstructorCard.jsx` exposes the visible profile label as an option. Name filtering and the public instructor API still supply the directory data.

The Figma search returned no layer named Directory on the interface design page. The layout adapts the portrait treatment from the Instructor profile and reviews frame and uses the shared catalog card styling as a reference.

With Vite and Laravel running, open `http://localhost:5173/instructors`. Verified all three seeded portraits, filtering by Maya, the empty state, opening Maya's profile and returning, and a one-column layout without horizontal overflow at 390px. Desktop rendered three columns. Targeted ESLint and the Vite build passed using their local Node entry points because the global npm wrappers could not start. Vite emitted a chunk-size warning.
