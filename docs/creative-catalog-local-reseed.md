# Local creative catalog reseed

Cleared Laravel configuration, backed up the local loopback MySQL database `trenedu`, ran migrations, and ran `ReplaceCreativeCatalogSeeder`. There were no outstanding migrations. The seeder replaced application records with the creative catalog. No live Stripe payments were made.

Database checks confirmed 8 courses, 24 lessons with YouTube IDs, 8 quizzes, 8 assignments, 24 enrollments, 32 submissions, 15 sample orders, and 12 accounts across the three roles. Current browser login and video playback were not exercised during this reseed.

The SQL backup and new login details are in the ignored `server/storage/app/private` directory. To verify in the UI, sign in with one of the new local accounts and open the course catalog or the role workspace.
