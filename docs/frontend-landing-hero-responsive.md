# Landing hero on small screens

`client/src/styles/index.css` keeps the text and lens side by side on tablets and centers the text, actions, and cropped lens on phones. On the smallest screens, the actions stack. The public navigation now hides its closed mobile menu immediately when resizing from desktop, avoiding a temporary blank header above the hero.

Open the landing page and check the heading, buttons, artwork, and navigation at phone, tablet, and desktop widths.

Verified seven viewport widths from 320px through 1280px without horizontal scrolling. Reviewed the phone and tablet layouts in the browser and checked that the mobile navigation opens and closes at 320px. Frontend lint, build, and `git diff --check` passed.
