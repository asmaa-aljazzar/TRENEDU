# Synchronize dev with main

The GitHub dev branch had one branch-specific merge commit and was missing 15 commits from main. Merging main at a1701f8 into dev at f87de81 resolved cleanly. Git calculated the same source tree as main before adding this handoff note. The merge retains both histories and brings the latest student, landing, payment, and reporting changes into the dev integration branch.

Run npm lint and build from client. Run PHPUnit from server with SQLite in memory. Verified frontend lint and production build against the identical main source tree, and PHPUnit passed 174 tests and 2,262 assertions. The integration is prepared on codex/sync-dev-with-main for review into dev.
