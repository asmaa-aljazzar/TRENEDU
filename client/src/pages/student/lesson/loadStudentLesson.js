import { readEnrolledCourses, readStudentPages } from "../studentCourseData";
import { studentLessonLinks } from "../studentLessonPaths";

export async function loadStudentLesson({ params, request }) {
  const { courseKey, lessonKey } = params;
  const { signal } = request;
  try {
    const courses = await readEnrolledCourses(signal);
    const course = courses.find(course => /^\d+$/.test(courseKey)
      ? String(course.id) === courseKey
      : course.slug === courseKey.replace(/^--(?=\d+$)/, ""));
    if (!course) return { notFound: true };

    const { items } = await readStudentPages(`/student/courses/${course.id}/lessons`, signal);
    const lessons = studentLessonLinks(course, items);
    const lesson = lessons.find(lesson => lesson.routeKey === lessonKey || String(lesson.id) === lessonKey);
    return lesson ? { courseId: course.id, lessonId: lesson.id, lessonPath: lesson.path, lessons } : { notFound: true };
  } catch (error) {
    if (signal.aborted) throw error;
    return { error };
  }
}
