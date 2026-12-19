# Student profile

The student profile is available at `/student/profile` from the dashboard sidebar. It shares the dashboard’s typography, ivory and burgundy palette, and responsive workspace navigation.

| Location | Purpose |
| --- | --- |
| `client/src/pages/StudentProfile.jsx` | Loads the signed-in student's account, controls view and edit modes, and replaces the displayed profile after a successful save. |
| `client/src/pages/StudentProfile.css` | Profile-specific layout and form styles. |
| `client/src/components/student/StudentProfile/` | Profile header, account details, and the personal information form. |
| `server/routes/api/student.php` | Registers `PATCH /api/student/profile` under the authenticated, active, verified API middleware. |
| `server/app/Http/Controllers/Student/StudentProfileController.php` | Updates the account from the authenticated session and returns the same user resource as `GET /api/user`. |
| `server/app/Http/Requests/Student/UpdateStudentProfileRequest.php` | Limits updates to a student’s own name and language and rejects account identifiers and authentication fields. |

The form prepopulates the saved name and language, supports English and Arabic as preferences, and sends only changed fields. Validation and failed saves preserve the draft and the last saved profile. The email, verification state, account status, and role are displayed as read-only account information. The selected language is saved as a preference. This page does not use it to translate the interface.

## Run locally

Start Laravel with the existing project configuration on `http://localhost:8000`. From `client`, run `npm run dev`. Open [Student Profile](http://localhost:5173/student/profile) with an active, verified student session. The [authentication setup](project-memory/step-4-authentication.md) documents Laravel login and the Sanctum cookie and frontend origin configuration.

## Verification

- `npm run build` and `npm run lint` passed.
- PHPUnit passed the student profile, student dashboard, and authentication suites on PHP 8.4.29 and isolated SQLite.
- Chromium exercised the desktop and mobile views, field and save failures with drafted changes intact, and the authenticated Laravel flow with separate frontend and backend origins. The saved name and language persisted after reloading against an isolated SQLite database.
