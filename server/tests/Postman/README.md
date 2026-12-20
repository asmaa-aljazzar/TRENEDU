# TRENEDU Postman API tests

Import `TRENEDU-backend.postman_collection.json` and `TRENEDU-local.postman_environment.json` into Postman, then select the **TRENEDU | Local** environment.

## Start the local API

The environment file only supplies Postman variables. Laravel and its database must be running separately. The checked-in `server/.env` defaults to MySQL database `trenedu`, so create that database once in MySQL/Wamp before migrating:

```sql
CREATE DATABASE trenedu CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Then from `server` run:

```powershell
php artisan migrate
php artisan db:seed --class=DemoDataSeeder
php artisan serve
```

If PHP is not on PATH with Wamp, use the installed PHP executable, for example `C:\wamp64\bin\php\php8.4.15\php.exe`.

Open `http://localhost:8000` in Postman. Run **01 Core smoke - Run this first** from the collection, or use the collection Runner to run every folder. Demo accounts use password `DemoAccess2026!`; the environment stores these local-only development credentials.

The core smoke folder is read-only. **02 Local demo writes** enrolls the `student.new` demo account and marks a lesson complete. To reset a disposable test database, run `php artisan migrate:fresh --seed --seeder=DemoDataSeeder`. This deletes data in the configured database.

**03 OpenRouter - Opt in** requires a configured server-side OpenRouter key and `run_ai=true`; it sends requests to the configured AI provider and can incur usage. **04 Stripe Sandbox - Opt in** requires Stripe test-mode keys and configured local Stripe prices; set the specific `run_stripe_*` switches to `true` only for actions you intend to exercise. Keep secret keys in `server/.env`, never in the Postman environment or collection.

The collection uses Laravel Sanctum cookie authentication and includes CSRF-cookie initialization and login requests. Keep Postman's cookie jar enabled for the `localhost` domain.
