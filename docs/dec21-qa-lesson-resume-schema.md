# Local lesson resume schema diagnosis

Live QA reported that `PUT /api/student/courses/12/lessons/24/visit` returned HTTP 500 because `enrollments.last_viewed_lesson_id` was unknown. Read-only inspection of MySQL `trenedu` confirmed that the column and its migration record are both absent. The sole pending migration is already in the repository.

When schema changes are authorized, run from `server/` using the existing local configuration:

```powershell
php artisan migrate --path=database/migrations/2026_12_20_140000_add_last_viewed_lesson_to_enrollments_table.php
```

This adds one nullable foreign key to `lessons.id` and uses SET NULL on deletion of the referenced lesson. Existing enrollments remain in place and start with a null resume lesson. No migration or demo enrollment was changed during diagnosis. Verify the column and migration record, and confirm a visit returns 204 only when saving a resume position is authorized.

The visit handler writes a resume pointer. Video and non-video lessons still have no verified learner completion path. Changing that workflow remains open.
