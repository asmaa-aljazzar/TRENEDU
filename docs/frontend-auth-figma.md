# Login and registration Figma alignment

`/login` and `/register` use the split layout and filmmaker image from the Login and Register frames in the project’s Figma export. The form column keeps the ivory palette, square fields, and account role panels. On narrow screens, the image becomes a short banner above the form.

Authentication still uses the real Laravel login and registration endpoints. Role previews explain where signed-in instructor and admin accounts go. Public registration creates student accounts, and its confirmation field remains visible beside the password on desktop. Instructor accounts still use the existing administrator workflow. Password recovery and email verification remain available through the existing routes.

Verified desktop and mobile layouts, password visibility, role preview, sign-in with all three account roles, and the return to the instructor profile. The registration request fields and transition to email verification were checked with a browser-only response. Targeted ESLint, Laravel tests, and the production build passed.
