import { readPositiveId, readEnrolledCourses, readStudentPages } from "./studentCourseData";

export async function loadCourseMaterials({ request }) {
  const query = new URL(request.url).searchParams;
  const { signal } = request;

  try {
    const courses = await readEnrolledCourses(signal);
    const courseId = readPositiveId(query, "course") ?? courses[0]?.id;
    if (!courseId) return { courses };

    const lessonsPath = `/student/courses/${courseId}/lessons`;
    const { items: lessons } = await readStudentPages(lessonsPath, signal);
    const lessonId = readPositiveId(query, "lesson") ?? lessons[0]?.id;
    const resources = lessonId ? (await readStudentPages(`${lessonsPath}/${lessonId}/resources`, signal)).items : [];
    return { courses, courseId, lessons, lessonId, resources };
  } catch (error) {
    if (signal.aborted) throw error;
    return { errorCode: error.response?.status ?? 500 };
  }
}
