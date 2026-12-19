import api from "../../../services/api";

// Builds the progress endpoint for a specific lesson in a course.
function progressUrl(courseId, lessonId) {
  return `/student/courses/${courseId}/lessons/${lessonId}/progress`;
}

// Reads the signed-in student's saved progress for this lesson.
// The optional signal lets the page cancel the request when the lesson changes.
export async function getLessonProgress(courseId, lessonId, signal) {
  const { data } = await api.get(progressUrl(courseId, lessonId), { signal });
  return data;
}

// Sends the progress update to Laravel and returns the saved result.
export async function updateLessonProgress(courseId, lessonId, payload) {
  const { data } = await api.put(progressUrl(courseId, lessonId), payload);
  return data;
}
