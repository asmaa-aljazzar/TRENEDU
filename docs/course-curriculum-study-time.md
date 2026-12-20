# Course curriculum study time and resources

Course details, Continue Learning, and the lesson player now show estimated study time and the number of attached resources. Course details show a total time and lesson count, with a full-width link for each lesson. Instructors can enter an optional study estimate when adding a lesson. When no estimate is set, Laravel approximates reading time and adds a planning allowance for video lessons. This is not the YouTube runtime.

Course details require a successful enrollment-checked lesson response before rendering the curriculum or the course-specific View assignments link. The assignments endpoint continues to restrict results to the learner’s active or completed enrollments.

Applied the migration locally and checked PHP syntax and the diff. To verify in the browser, compare the course as an enrolled and unenrolled student, then open an enrolled lesson and compare its resource count with the resources section. Browser verification is pending.
