# Student lesson navigation

Course details, Continue Learning, Course Progress, and the player curriculum now link to lessons by course and lesson ID. The student lesson loader still resolves older named links and keeps task IDs when redirecting to the current URL. Lesson access continues through the existing enrollment and content endpoints.

To verify, sign in as an enrolled student and open a lesson from a course's details and from Continue Learning. Switch lessons from the player and open an older named lesson or task link.

Browser verification on the local app in Brave used a signed-in student enrolled in Laravel API Foundations. Clicking **Build your first route** in course details and in the **Continue Learning → View lessons** dialog opened `/student/courses/1/lessons/1` both times. The lesson heading, curriculum, and reading material rendered on both visits.
