# Public footer

[PublicLayout.jsx](../client/src/layouts/public/PublicLayout.jsx) uses `.site-footer` for the brand and instructor directory link. The footer styles live in [PublicLayout.css](../client/src/layouts/public/PublicLayout.css) and stack the content below 650px. The old global footer selectors were removed. The existing footer content was kept because the reviewed Figma frames do not specify a footer.

The review checked the JSX, layout CSS, router import, and global selectors on disk. No browser check was performed for this step. The desktop navigation still shares some overlapping rules with the global stylesheet, and the Figma Start creating action needs a confirmed URL.
