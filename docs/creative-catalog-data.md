# Creative catalog data

The Desktop checkout’s local MySQL database `trenedu` now contains an English-language catalog for the creative academy. It includes five disciplines, eight courses, three approved instructor profiles, 24 reading lessons, eight visual study clips, 16 assessments, eight learners, 24 enrollments, 15 completed order records, eight reviews, and 32 submissions. These order records are local fixtures with no Stripe identifiers. The course covers, instructor portraits, and short visual references come from the existing design prototype.

The course cover migration adds a nullable field for compatibility with existing records. The public API serves cover and portrait URLs to the landing page, catalog, course details, search cards, and instructor pages. The videos are lesson resources linked alongside the written lessons.

The pre-replacement database dump and current local access details are in the ignored `server/storage/app/private/` directory. The replacement ran in one transaction with foreign keys enabled. It applies only to the local loopback MySQL database named `trenedu`.

To reproduce the catalog, back up the local database, run `php artisan migrate` from `server`, set `TRENEDU_CATALOG_PASSWORD` for the current shell, and run `php artisan db:seed --class=ReplaceCreativeCatalogSeeder`. This explicitly replaces local application records. The existing test fixture seeders still serve the engineering and Postman tests.

Verified the database row counts, the public text scan, and HTTP responses for all 11 images and eight short clips. Chromium checks covered the featured course covers, catalog, an instructor profile, login for each of the three roles, and access to a reading lesson and its visual resource as an enrolled student. Targeted PHP tests passed with 149 assertions. Frontend lint and the build passed with Vite’s bundle-size warning.
