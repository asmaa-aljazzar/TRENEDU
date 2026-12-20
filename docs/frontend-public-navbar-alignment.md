# Public navbar alignment

`client/src/layouts/public/PublicLayout.jsx` and `PublicLayout.css` arrange the desktop header into a brand column, centered navigation, and compact account actions. The active link uses a light background. At 1024px and below, the disclosure places account actions below the navigation links. Both layouts use the existing role and verification destinations.

Open `/` to check the header and its links. The live administrator session showed centered desktop links and a visible current-page state. At 390px, the menu displayed the account actions, closed with Escape, and produced no horizontal overflow. Guest rendering was reviewed in code. Production build and targeted ESLint passed.
