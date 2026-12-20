# Local creative catalog reseed

On 2026-12-20, the user requested replacing the local MySQL `trenedu` data with the creative catalog. The earlier standalone `CreativeCatalogReviewsSeeder` run added zero rows because none of its eight course slugs were present.

From `server`, ran `php artisan config:clear`, backed up the database, ran `php artisan migrate --no-interaction` (no pending migrations), and ran `php artisan db:seed --class=ReplaceCreativeCatalogSeeder --no-interaction`. The replacement called `CreativeCatalogReviewsSeeder`. A generated local password was supplied through `TRENEDU_CATALOG_PASSWORD` and removed from the shell afterward.

- Backup: `server/storage/app/private/trenedu-before-catalog-20261220-114520.sql`
- Local demo sign-in details: `server/storage/app/private/trenedu-catalog-access-20261220-114520.txt`

Both files are Git-ignored. Verified directly in the database: 5 categories, 8 courses, 24 lessons, 16 reviews, and 12 users. Browser sign-in and backup restoration were not tested.
