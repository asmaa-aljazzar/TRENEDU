# Course player route loading

The [React Router configuration](../client/src/app/router.jsx) now imports the Course Player only when its existing lesson route matches. It uses a main landmark and loading message during the initial route load. The lesson route still uses the existing access checks, curriculum, Laravel reads, and Markdown renderer.

Run `npm run build` from `client/`. The initial JavaScript bundle changed from 663.07 kB to 542.26 kB. Gzip size changed from 203.20 kB to 166.92 kB. The deferred player chunk is 124.38 kB before gzip. Vite continues to emit its 500 kB chunk warning for the entry bundle.

With Laravel and Vite running, open a seeded enrolled lesson by direct URL and from the student's learning flows. The browser route audit loaded the course player at all six viewport widths with one main landmark and zero axe violations in the two representative scans. The student lesson dialog also loaded real Laravel lesson data in the keyboard interaction check. [Frontend polish report](moutasem-frontend-polish.md)
