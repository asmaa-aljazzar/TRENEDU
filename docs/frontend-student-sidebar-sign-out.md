# Student sign-out controls

Removed the inline **Sign out** button from Course recommendations, Course materials and resources, and Course progress. Logout is available under the username in the shared student sidebar. These routes use the shared login redirect if the session expires.

Browser verification covered the three pages, direct access to Course progress as a guest, and successful logout from the sidebar to `/login`. Frontend lint and build passed.
