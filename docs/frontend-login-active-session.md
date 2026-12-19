# Login with an active session

Opening `/login` with an active Sanctum session previously allowed the form to submit to Laravel's guest-only login route. The browser displayed `Network Error` after Laravel redirected the request. `client/src/pages/public/Login.jsx` now checks `/api/user` first, opens the instructor workspace for an active session, and shows the login form after a 401. Other session errors display a retry action. `client/src/services/api.js` gives network errors a connection-specific message.

With Vite at `http://localhost:5173` and Laravel at `http://localhost:8000`, opening `/login` while signed in redirected to `/instructor/profile`. After logout, entering the demo instructor credentials opened the same profile again. No backend configuration change was required.
