# Public mobile menu control

The public header toggle uses a centered, fixed-size icon with a transparent resting background and a contrast state when the menu is open or hovered. It retains a 44px target, the existing expanded state and accessible labels, and Escape dismissal.

Open a public page below 651px and toggle the navigation. The changes are scoped to `PublicLayout.jsx` and `PublicLayout.css`. Frontend lint, build, and `git diff --check` passed.
