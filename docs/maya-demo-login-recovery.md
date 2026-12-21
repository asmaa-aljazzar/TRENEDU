# Maya demo login recovery

## Change

Maya's existing local demo account (`maya.nasser@trenedu.test`) had `status=suspended`. Restored only that account to `active` in the local `trenedu` database. No password, seeder, or authentication code changed; the database was not reset.

## Relevant code and route

- `server/app/Http/Requests/Auth/LoginRequest.php` requires `status=active` during authentication, so a suspended account receives the usual credentials error.
- `server/database/seeders/CreativeCatalogSeeder.php` creates Maya as active on a fresh seed, but skips databases that already contain users or courses.
- Sign-in route: `/login`; instructor landing route: `/instructor/analytics`.

## Verification

- Checked the existing Maya password hash against the shared local demo password; it matched.
- Reproduced the credentials error in the browser while Maya was suspended.
- After restoring `active`, signed in as Maya in the local browser and observed the instructor workspace at `/instructor/analytics`.
- No other demo account status changed. All other creative demo accounts were already active when checked.

## Open work

The login form uses the standard credentials error for suspended users. If the team wants an account-specific explanation, decide whether to disclose suspension status at sign-in and update the authentication response accordingly.
