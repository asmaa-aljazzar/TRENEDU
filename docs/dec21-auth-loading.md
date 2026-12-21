# Sign-in and sign-out progress indicators

`Login.jsx`, `WorkspaceSidebar.jsx` and `StudentNavbar.jsx` remove the compact skeleton under the login and logout actions. The action labels indicate progress, the buttons remain disabled during the request, errors remain visible, and the full session-check skeleton still renders.

Verified by build and changed-file lint. The review covered the existing session and redirect code. No live sign-in, logout, or email request was sent during this pass.
