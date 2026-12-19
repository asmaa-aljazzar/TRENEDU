# Landing hero video

The public home hero in `Home.jsx` uses the supplied TRENEDU Ivory Hero MP4 across the full section. `styles/index.css` places the heading and actions over the empty left side and gives the lens its own space beneath the text on narrow screens. The section has no card frame.

The local media is in `client/public/trenedu-ivory-hero.mp4` with a still from the first frame in `client/public/trenedu-ivory-hero-poster.png`. The video loops silently in place, provides a playback toggle, and starts paused when the device requests reduced motion.

Open `/` with the local frontend running to check the hero, responsive layout, and playback toggle.

Browser verification confirmed pause and resume, a full-width hero without a border at 1280px and 390px, and the mobile text above the video. Frontend lint, the production build, and `git diff --check` passed.
