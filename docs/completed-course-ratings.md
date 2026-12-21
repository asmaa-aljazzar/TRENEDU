# Course and instructor ratings

Run php artisan migrate in server to add nullable instructor feedback to reviews. ReviewPolicy checks completion of all current lessons. ReviewReportPolicy uses enrollment access separately. CourseReviewForm collects two scores and optional comments in one review per learner and course. The instructor profile calculates a separate average excluding legacy null scores.

Open a completed course or lesson and select Rate course and instructor. Chrome verified separate star inputs with Lina, mobile width and absence of the form on an unfinished course. Test ratings were not posted to the live catalog. All 15 targeted Laravel tests, client build and targeted lint passed.
