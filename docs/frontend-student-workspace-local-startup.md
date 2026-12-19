# Local student workspace startup

Two Vite servers were answering port 5173 on different loopback addresses. The prototype answered on IPv4 and the desktop client answered on IPv6, which caused one browser to show the prototype 404 for student routes. The desktop client was started from `client` on port 5174 without stopping either existing server.

A local, ignored `server/.env` was created from the template and initialized with an application key. The local frontend origin and Sanctum stateful host are configured for `localhost:5174`. Local session and cache storage use files, so the login screen can load while the application database is being configured.

Verified the dashboard and profile routes in Chromium at `http://localhost:5174`. Laravel on `localhost:8000` accepts the frontend origin and returns 401 for a guest, and the dashboard shows the sign-in form. The default local MySQL instance was reachable, but had no `trenedu` database and no schema matching the core TRENEDU tables. Existing data still needs to be located or imported. No database was created or seeded.
