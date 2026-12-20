# Instructor sidebar link spacing

`client/src/styles/index.css` increases the vertical gap and minimum link height in the compact instructor sidebar. The gap and height scale down on shorter viewports, and there is additional space between the two mobile columns.

Open `/instructor/analytics` as an instructor and inspect the sidebar. The live desktop check found nine links, a row gap of about 7px, and a link height of about 39px. All sidebar links and Log out fit without internal scrolling. The production build passed with Vite’s bundle size warning. The mobile layout was not rechecked in this step.
