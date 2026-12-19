# Student course details layout

The student course details page at `/student/browse/:slug` uses a wide overview with the instructor link on the right and a divider below. The lessons panel places Assignments beside the heading, followed by numbered lesson links and the Open course lessons action. Both header rows wrap at narrow widths.

`CourseEntry.jsx` and `CourseEntry.css` contain the layout. Open Laravel API Foundations from My Courses as an enrolled student to compare the view with the supplied reference and verify the lesson and assignment links.

Browser checks at 1280px and 390px confirmed the lesson list appears below the heading and the page has no horizontal scroll. At 1280px, the instructor link aligns to the right and Assignments sits beside the heading. The Assignment link still points to the course-filtered list. Frontend lint, the build, and `git diff --check` passed.
