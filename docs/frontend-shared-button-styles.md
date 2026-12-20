# Shared button styles

The landing page’s primary and secondary button styles now also cover the catalog, student profile and lessons, instructor actions and reports, administration, and payment pages. Primary buttons use burgundy and deepen on hover. Secondary buttons use an ivory surface and warm beige on hover. They share the landing page’s rounded corners, minimum height, and keyboard focus treatment, with smaller variants where the student dashboard needs tighter spacing. Disabled buttons keep their resting appearance on hover.

`client/src/styles/index.css` provides the shared styles. Payment and profile components use those styles instead of local color and hover rules. Compact controls such as dropdowns and menus use the same palette while keeping their layouts.

Chromium checks sampled the landing and catalog pages, student profile controls, lesson completion and resources, checkout, instructor analytics, and admin categories. They covered normal and hover colors, keyboard focus, and disabled pagination. The resource download button was checked with a browser-only fixture. Checkout was checked without submitting payment. Targeted ESLint, the production build, and `git diff --check` passed.
