# Instructor assessment creation

Assignments & quizzes at `/instructor/quizzes` shows the manual creation form for every selected lesson in an instructor's own courses, including published courses. Laravel's task creation policy checks access to the course and lesson. Editing and deleting assessments and generating quizzes with AI retain their existing rules.

To verify, select a published course and a lesson, save an assignment from the manual form, and confirm it appears in Lesson assessments. An enrolled student can find it on the lesson page and the Assignments page. The frontend and policy were reviewed in code. Browser and API verification are pending.
