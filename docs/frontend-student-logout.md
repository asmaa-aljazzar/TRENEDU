# Student dashboard logout

The shared student sidebar shows a Log out button when the signed-in student's profile is loaded. The button refreshes the Sanctum CSRF cookie and posts to the existing Laravel logout route. After success, the browser returns to the dashboard and requests the guest state. The student remains on the page with a retryable error when the API fails. The same sidebar is used on the dashboard and profile.

Verified the simulated success and failed-request paths in Chromium on the running frontend, including the CSRF header and the return to the sign-in form. ESLint, the production frontend build, and the 19 Laravel authentication tests passed. The browser flow used simulated responses because the local Laravel server was unavailable.
