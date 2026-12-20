import api from "../../../services/api";

export async function updateLessonProgress(courseId, lessonId, payload) {
  const { data } = await api.put(`/student/courses/${courseId}/lessons/${lessonId}/progress`, payload);
  return data;
}
