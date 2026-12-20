# Landing footer social media

The original fallback described below was replaced with [sample social profiles](frontend-landing-footer-social-examples.md).

Replaced **Your account** with **Social media** on the landing page footer. Set the official HTTPS URLs using the optional Instagram, LinkedIn, and Facebook variables listed in `client/.env.example`, then restart Vite or rebuild the client and open `/`. The footer shows the configured platforms or **Coming soon** when none are configured.

Verified in Edge that the landing footer shows **Social media** and **Coming soon**. Targeted ESLint, Vite build, and `git diff --check` passed. Real account URLs are pending. Vite reported a chunk-size warning.
