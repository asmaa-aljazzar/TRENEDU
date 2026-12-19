# Lesson links from courses

The [course details page](../client/src/pages/public/CourseEntry.jsx) now lists available lessons as links for enrolled learners. The [Continue Learning dialog](../client/src/components/student/StudentDashboard/ContinueLearning.jsx) uses the same lesson links. The Laravel enrollment check still controls access to the lesson list and player.

With seeded data, sign in as the enrolled student. Open **Browse Courses**, choose **Laravel API Foundations**, and select **Build your first route**. From **Continue Learning**, the same lesson is available under **View lessons** for that course.

Verified both paths in the browser. They opened `/student/courses/1/lessons/1` and displayed the lesson. Frontend lint and build passed.
