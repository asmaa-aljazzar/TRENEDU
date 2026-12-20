# Instructor sidebar account position

`client/src/styles/index.css` now lets the compact sidebar account row use the shared automatic top margin. The name and Log out button sit at the bottom of the desktop sidebar when there is room. In the mobile layout they follow the navigation links.

To verify, run `npm run dev` from `client`, sign in as an instructor, and open `/instructor/course-performance`. Check the row at desktop and mobile widths. The production build and CSS diff check passed. Live browser verification remains open.
