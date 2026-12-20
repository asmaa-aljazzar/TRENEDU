# Landing footer palette

The footer on the public home route uses the same warm surface as the header. `client/src/layouts/public/PublicLayout.css` applies the existing sand, ink, and divider tokens. Footer links and branding inherit the shared burgundy accent.

Run `npm run dev` from `client` and scroll to the footer on `/`. Chromium checks at 1280px and 390px verified that the header and footer both render in `#E6DCCC`, the footer text uses `#291821`, and the links use `#892844`.
