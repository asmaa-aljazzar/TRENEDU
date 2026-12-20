# Default creative catalog seeder

`php artisan db:seed` now loads the creative catalog for photography, content creation, editing, and related topics. On an empty local or testing database, set `TRENEDU_CATALOG_PASSWORD` in the shell and run the seeder. Databases with existing accounts or courses are skipped. The separately named replacement seeder still requires the local loopback MySQL database.

Programming fixtures are only loaded when explicitly invoking `DemoDataSeeder` for the engineering tests or Postman collection. The tests and Postman instructions now name that seeder directly. No local database records were replaced during this change.
