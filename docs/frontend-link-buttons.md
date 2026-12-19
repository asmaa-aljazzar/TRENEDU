# Project-wide link styling

Navigation and external links across the public pages, account flows, student workspace, instructor workspace, administration, and payment pages now use button styling. The saved destinations, query strings, navigation state, active indicators, and external link targets stay intact. Existing payment buttons keep their payment-specific styling.

The shared style is defined in `client/src/styles/index.css`. Public header and student dashboard styles control spacing and active appearance. The lesson player applies the style to curriculum entries, resource links, and links rendered from lesson Markdown.

Run `npm run dev --prefix client` with the local Laravel API. Open the public catalog, the student sidebar and a lesson, the instructor workspace, and admin transactions to inspect the link styling and navigate. On a narrow screen, open the public menu to see the stacked controls.

Verification covered a source audit of link renderers, frontend lint, the production build, and `git diff --check`. Visual checks in the browser remain open.
