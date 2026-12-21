# Automatic lesson completion

Run php artisan migrate from server. The learner progress PUT accepts open, start and sample events. TrackedVideo samples YouTube playback. LessonCompletion in Laravel merges distinct watched intervals, checks all assignment submissions and passing quiz attempts, and records completion once. SubmissionController also checks on submission and manual quiz grading. Reading-only lessons complete on open. Existing earned completions are retained.

Check a lesson at 90% coverage, submit its assignments and pass its quizzes. The manual toggle is gone. Browser playback telemetry depends on reported player timing and is not proof of attention.

Local migration, targeted ESLint, build and 32 Laravel tests passed. Chrome loaded the YouTube API and the real progress endpoint. A simulated player and progress response verified the UI transition. Full live playback through 90% remains unverified.
