# Shared login after logout

The student dashboard and profile no longer render their own credential form. Their shared student data state sends signed-out visitors to `/login` and preserves the requested route for a student who signs back in. Course progress, materials, and recommendations also use the shared login.

Successful logout from the student sidebar, student course pages, email verification screen, instructor workspace, and admin workspace now goes to `/login`. Failed logout requests still show a retryable error.

With Laravel and Vite running, open `/student/dashboard` or `/student/profile` while signed out, sign in as a demo student, and use **Log out**. The shared form should open each time. Browser checks covered both routes, the course progress **Sign out** action, and instructor and admin logout. Frontend lint and build passed. The existing bundle-size warning remains.
