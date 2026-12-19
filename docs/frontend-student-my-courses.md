# My Courses

The student sidebar now opens [My Courses](../client/src/pages/student/MyCourses.jsx) at `/student/my-courses`. It lists accessible active and completed enrollments across all API pages. Each card opens its course details and lesson links. The empty state links to Browse Courses.

The former Course Materials URL redirects to My Courses. Course Progress links to My Courses and opens individual lessons in the player, where lesson resources are still available.

Browser verification with the seeded student showed both accessible course enrollments and excluded the refunded enrollment. The course details and Course Progress both opened the requested lesson. The old Course Materials URL redirected to My Courses. Frontend lint and build passed.
