# Landing page Figma alignment

The public home route now follows the ivory and burgundy desktop and mobile Figma frames around the existing video hero. The landing header adds Start creating, which opens the course catalog as in the desktop frame. The desktop discipline strip lists five disciplines and the mobile strip shows the three in the mobile frame.

Featured cards in `client/src/pages/public/Home.jsx` open the live catalog entries. `Home.css` provides the horizontal card layout and responsive spacing. The cards use existing artwork for supported creative categories and a neutral placeholder for other categories because the public catalog API has no course cover field. The instructor section and footer continue to link to the existing public directory. Landing-specific header styling lives in `client/src/layouts/public/PublicLayout.css`.

Run `npm run dev` from `client` and open `/` with Laravel running to see the current catalog. Chromium checks at 1280px and 390px used stubbed API responses. They covered the featured card links and artwork, instructor link, mobile menu and Escape focus, and catalog empty, error, and retry states. The hero markup and playback component matched the previous revision, and the play and pause controls worked. Targeted ESLint and the production build passed. Vite reported a bundle-size warning.
