# Landing call-to-action motion

The closing “The world is your frame” banner on `/` moves its existing desert image as the section scrolls through the viewport. `client/src/pages/public/Home.css` applies a small pan and zoom with a CSS view timeline. The heading and course link sit on a stationary overlay. Older browsers with a hover pointer get a slow hover zoom. The image stays still when reduced motion is enabled.

Run `npm run dev` from `client` and scroll down the homepage. Brave showed the image transform changing with scroll position. The 390px preview had no horizontal overflow, and the call to action retained its `/courses` route. The production build passed. The reduced-motion and older-browser behaviors were checked in the CSS, with live verification still open.
