# Lesson completion and resume

The enrolled course page and the lesson sidebar mark completed lessons. The course page shows the completed lesson count. The lesson page places Next lesson beside the completion control below the player and leaves it off the final lesson. Saving a completion updates the sidebar immediately.

The lesson page saves the last opened lesson on the signed-in learner’s enrollment with `PUT /api/student/courses/{course}/lessons/{lesson}/visit`. The existing learner lesson list includes completion and last-viewed flags. Continue lesson opens the saved lesson if it is incomplete, then looks for an incomplete lesson starting from that point. It falls back to the first incomplete lesson if needed. Courses without activity offer Open first lesson, and completed courses offer Review lessons.

Run `php artisan migrate` from `server` to add the nullable enrollment field. Open an enrolled course, confirm existing completions, navigate with Next lesson, and return to the course page to check the Continue lesson destination. Resume is at the lesson level.

The migration ran on local MySQL. The client build and targeted ESLint passed. Laravel passed 27 course content, progress, dashboard, and enrollment tests, including learner isolation and deleted lesson handling. In Chrome with Lina Haddad’s account, the badge updated after both marking and unmarking a lesson, Next lesson opened the following lesson and stopped at the final lesson, and Continue lesson returned to the last opened lesson after going back to the course page. The lesson page fit at 390px without horizontal scrolling. The test restored the original completion count and recorded the final lesson as the latest visit for the example enrollment.
