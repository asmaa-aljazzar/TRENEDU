# Local MySQL configuration change

On 2026-12-20 the user changed the ignored `server/.env` in this checkout to use a new local MySQL database. No credential values are recorded here. The active configuration is local, uses MySQL, and names the database `trende`. The user owns the `.env` file; later verification did not replace it.

Before migration, `php artisan migrate:status` reported that the migration table was absent. `php artisan migrate --seed --no-interaction` then created the project schema and ran `DemoDataSeeder` successfully. A subsequent migration status check showed the final migration as ran. The demo accounts and courses are available in the browser through Laravel on `http://localhost:8000` and Vite on `http://localhost:5173`.

The sibling `../TRENEDU/server/.env` was inspected only for configuration context. Its secrets, Stripe settings, and AI settings were not copied into tracked files. A temporary portable Python 3.13.11 runtime was downloaded from Python.org into the system temp directory and its official MD5 checksum was verified. The repository browser verifier expects MySQL 8, while the available XAMPP server is MariaDB 10.4, so verification used the running app and browser directly.

To verify later, run `php artisan migrate:status` from `server/`, start Laravel with `php artisan serve --host=localhost --port=8000`, and start Vite from `client/`. Do not run `migrate:fresh` against this database without deciding to erase its data.
