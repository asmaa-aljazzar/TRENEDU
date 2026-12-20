# Landing page marquee and footer

The landing route now adds a looping discipline strip, an illustrated discipline grid, a closing link to the course catalog, and a dedicated footer. The layout extends the ivory and burgundy Figma landing frame with the discipline and closing sections from the project prototype. The new footer applies to the landing route and links to existing catalog, instructor, and account pages. The three new landing images came from the existing design prototype.

The strip has a pause and resume control and pauses on hover. Keyboard focus stops the layout at the first group, and reduced-motion users get a static list with the same five links. The discipline links use the existing catalog search by topic. Featured cards and instructor listings retain their existing public API calls.

Run `npm run dev` from `client` to open the landing route. Chromium checks at 1280px and 390px used stubbed catalog and account data to verify movement, pause and resume, keyboard navigation, reduced motion, topic searches, images, footer links, and the return-to-top link. The hero markup and video component matched the original revision. Targeted ESLint and the production build passed with Vite’s bundle-size warning.
