# Public navigation and mobile menu

[PublicLayout.jsx](../client/src/layouts/public/PublicLayout.jsx) and [PublicLayout.css](../client/src/layouts/public/PublicLayout.css) now live together under `client/src/layouts/public/`. The router imports the new location. The desktop navigation marks the current route through `NavLink`. On mobile, the menu button exposes its expanded state and selecting a link closes the menu.

Lint and the production build passed, with the existing bundle-size warning. The first review found that the global display rule could override the mobile hide rule. The mobile hide and open rules now use `.site-header.public-site-header nav` and take priority. The desktop gap and default link styles still overlap with the global header rules.

The design references and footer limitations are recorded in [frontend-figma-reference.md](frontend-figma-reference.md).
