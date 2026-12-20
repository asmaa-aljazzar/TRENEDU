# Landing hero and strip viewport fit

The landing hero in `client/src/styles/index.css` uses the first screen's available height after the header and discipline strip. `client/src/pages/public/Home.css` supplies the shared strip sizing and header allowance. Shorter viewports get more compact hero typography or mobile video sizing.

Open `/` at the top of the page. Verified in Edge that the bottom of the strip was within the viewport at 1230×675, 1440×760, 768×600, 390×700, and 390×600. Very short windows and expanded mobile navigation can still require scrolling.
