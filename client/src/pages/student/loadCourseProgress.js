import { readEnrolledCourses, readPositiveId, readStudentPages } from "./studentCourseData";
import { studentLessonLinks } from "./studentLessonPaths";

export async function loadCourseProgress({ request }) {
  const query = new URL(request.url).searchParams;
  const { signal } = request;

  try {
    const courses = await readEnrolledCourses(signal);
    const courseId = readPositiveId(query, "course") ?? courses[0]?.id;
    if (!courseId) return { courses };

    const coursePath = `/student/courses/${courseId}`;
    const [progress, lessonList] = await Promise.all([
      readStudentPages(`${coursePath}/progress`, signal),
      readStudentPages(`${coursePath}/lessons`, signal),
    ]);
    const { summary } = progress;
    if (![summary?.total_lessons, summary?.completed_lessons, summary?.completion_percentage].every(Number.isInteger)) {
      throw new Error("Invalid progress summary");
    }

    const completedIds = new Set(progress.items.filter(row => row.is_completed).map(row => row.lesson_id));
    const course = courses.find(course => Number(course.id) === Number(courseId));
    if (!course) return { courses, errorCode: 404 };
    const lessons = studentLessonLinks(course, lessonList.items)
      .map(lesson => ({ ...lesson, completed: completedIds.has(lesson.id) }));
    return { courses, courseId, summary, lessons };
  } catch (error) {
    if (signal.aborted) throw error;
    return { errorCode: error.response?.status ?? 500 };
  }
}
