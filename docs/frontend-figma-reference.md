# TRENEDU frontend Figma reference

Use this reference for the shared UI and Course Player work. Values marked as measured came from Figma's Properties panel. Implementation choices and unresolved design details are listed separately.

## Figma frames

| Frame | Use |
| --- | --- |
| [Landing page](https://www.figma.com/design/v8JuHGpHc18ZUrGHMiyzpZ/TRENEDU-%E2%80%94-Creative-LMS?node-id=16-116) | Desktop public header and featured course cards |
| [Mobile landing page](https://www.figma.com/design/v8JuHGpHc18ZUrGHMiyzpZ/TRENEDU-%E2%80%94-Creative-LMS?node-id=16-1591) | Mobile brand and menu button |
| [UI foundations and components](https://www.figma.com/design/v8JuHGpHc18ZUrGHMiyzpZ/TRENEDU-%E2%80%94-Creative-LMS?node-id=16-58) | Palette, typography, buttons, fields, badges, and answer states |
| [Student dashboard and course recommendations](https://www.figma.com/design/v8JuHGpHc18ZUrGHMiyzpZ/TRENEDU-%E2%80%94-Creative-LMS?node-id=16-505) | Desktop student navigation and dashboard shell |
| [Mobile student overview](https://www.figma.com/design/v8JuHGpHc18ZUrGHMiyzpZ/TRENEDU-%E2%80%94-Creative-LMS?node-id=16-1655) | Compact student header and stacked cards |
| [Instructor course editor](https://www.figma.com/design/v8JuHGpHc18ZUrGHMiyzpZ/TRENEDU-%E2%80%94-Creative-LMS?node-id=16-1076) | Instructor navigation, forms, and course outline |
| [Course player and reading material](https://www.figma.com/design/v8JuHGpHc18ZUrGHMiyzpZ/TRENEDU-%E2%80%94-Creative-LMS?node-id=16-634) | Lesson header, player, curriculum, reading panel, and completion action |

## Shared styles

| Token | Verified value |
| --- | --- |
| Ivory page background | `#F5EFE4` |
| Warm surface for headers and sidebars | `#E6DCCC` |
| Burgundy actions and accents | `#892844` |
| Plum ink | `#291821` |
| Muted rose | `#C68C9D` |
| Panel background and border | `#FFF9F1` and `#D9C9BD` |
| Selected lesson row | `#F8E4E7` |

Use Space Grotesk for headings and Manrope for body text. The sampled lesson frame uses a 43px bold title, 19px bold panel headings, and 16px regular reading text. Each has 125% line height. The foundations frame shows solid burgundy primary actions, light outlined secondary actions, labeled fields, status badges, and distinct selected and unselected answer rows.

## Public navigation and footer

- The desktop landing frame is 1280 × 880px. Its warm surface header measures 1280 × 72px. The brand is on the left, the navigation is centered, and the actions are on the right.
- The navigation labels in order are **Explore**, **Courses**, **Instructors**, and **My Studio**. The active page uses burgundy. The right side shows **Log in** as a light action and **Start creating** as a solid burgundy action. The measured Start creating target is 215 × 44px in the desktop frame.
- The mobile landing frame is 390 × 844px. The header is 390 × 62px and uses the same warm surface. It shows the brand and a square menu button. The expanded menu and the CSS breakpoint were not specified in the reviewed frame.
- The desktop and mobile landing frames do not show a footer. Searching for a footer on the interface design page yielded no named matching layer. Keep the existing brand and **Find an instructor** link until the team confirms a footer reference.
- The app has routes for the four navigation links and login. The current router has no public registration route. Confirm the intended production destination before adding the Start creating action.

Work in [PublicLayout.jsx](../client/src/layouts/public/PublicLayout.jsx) and [PublicLayout.css](../client/src/layouts/public/PublicLayout.css). Keep the outlet and existing destinations. The footer now has local styles. Preview the change at 1280px and 390px and check keyboard focus and navigation.

## Other shared work

| Area | What to carry forward |
| --- | --- |
| Student layout | The desktop student workspace uses a 236px warm sidebar with Overview, My learning, Practice quiz, and Recommendations. The account area and Switch role appear at the bottom. Mobile uses the brand and menu header. Coordinate the real destinations with Dania. |
| Instructor layout | The editor uses the same desktop shell pattern. Keep the routes and instructor session behavior already in `Studio.jsx` while aligning the visuals. |
| Shared cards and forms | Public featured cards show an image, title, instructor, and action. Student cards show progress or next actions. Keep those different contents while reusing the surface, border, fields, and button styles. |
| Course Player | The measured desktop video and curriculum are 612 × 326px and 320 × 326px with a 22px gap. The reading panel below spans 954px. The design shows completion and return actions under the reading content. |
| Toasts, skeletons, confirmations, and role changes | Use the existing shared components. The reviewed frames did not establish a full set of visual variants. Role change cleanup is an application requirement. Clear transient UI and leave course records intact. |
| Verification | Record which responsive and keyboard states were checked. Update this file if a design decision changes. |

The desktop and mobile public frames and the foundations frame were inspected for this step. The current implementation was reviewed on disk. No frontend styles or components were changed.
