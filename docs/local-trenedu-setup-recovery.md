# Local TRENEDU database and application key

On 2026-12-20, the user ran `php artisan migrate` and accepted Laravel's prompt to create the local `trenedu` schema, then ran `php artisan db:seed`. A read-only query confirmed 23 applied migrations and seven seeded courses.

The course catalog still returned HTTP 500. Laravel logged a missing application encryption key, and `server/.env` had an empty `APP_KEY`. From `server`, the assistant ran `php artisan key:generate --no-interaction` and `php artisan config:clear`. The key is in the ignored local environment file. Backend source files were untouched.

The public `GET /api/courses` endpoint at `http://127.0.0.1:8000` returned three courses successfully with the frontend origin header. Guest `GET /api/user` returned the expected HTTP 401. Browser rendering after a refresh was not checked.
