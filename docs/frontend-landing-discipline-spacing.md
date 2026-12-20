# Landing discipline strip spacing

The discipline strip under the video hero now uses narrow, consistent gaps around each title and slash. `Home.jsx` renders repeating groups and `Home.css` moves the strip by the width of one group each cycle. The same spacing applies where one group meets the next, including on wide screens. Keyboard and reduced-motion users have access to one set of the five discipline links.

Chromium checks confirmed the gaps, continuous coverage at widths from 390px to 3840px, pause and resume, keyboard focus on mobile, and the static reduced-motion layout. Targeted ESLint and the production build passed.
