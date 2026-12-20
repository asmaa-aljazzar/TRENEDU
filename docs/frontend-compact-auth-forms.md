# Compact login and registration forms

Removed the role preview from login and the account-type panel from registration. Laravel assigns the student role at registration, and login uses the authenticated account role to select the workspace. Password confirmation and recovery keep their existing behavior.

`AuthLayout.css` centers the form in a compact panel and makes the existing filmmaker photograph fill the other side on desktop. On mobile, the photograph is a thin brand banner. The form width and gaps are capped so the primary action and account link fit in the initial viewport.

Chromium verified both forms at 1280×720, 960×570, 390×700, and 320×568. A browser-only signup response verified that the form submits account fields without a role and continues to email verification. Live logins routed all three roles to their respective workspaces.
