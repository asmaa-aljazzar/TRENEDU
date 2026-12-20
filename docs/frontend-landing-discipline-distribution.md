# Landing discipline strip distribution

`client/src/pages/public/Home.css` now distributes the five discipline links across a group up to 66rem wide. The separators sit between the centered labels, and a maximum group width prevents the gaps from growing indefinitely on wide displays. The repeat travels one group every 28 seconds.

Chromium checks at 390px, 1050px, 1280px, 1600px, and 3840px verified the spacing on both sides of the separators and continuous coverage. Pause and resume, keyboard navigation on mobile, and the static reduced-motion layout passed. The production build passed.
