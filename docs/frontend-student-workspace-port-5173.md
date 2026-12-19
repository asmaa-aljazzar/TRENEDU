# Local student workspace on port 5173

The local Laravel environment now accepts the running desktop Vite frontend at `http://localhost:5173`. The ignored `server/.env` sets the frontend origin and Sanctum stateful hosts for port 5173. Neither server was started or stopped.

Verified a 401 guest response with the correct allowed origin from Laravel on port 8000. Chromium opened [Student Dashboard](http://localhost:5173/student/dashboard) and rendered the student sign-in form. Connecting the existing TRENEDU database remains pending.
