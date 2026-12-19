import api from "../../services/api";

export async function loadCourseRecommendations({ request }) {
  try {
    const { data } = await api.get("/student/recommendations", {
      headers: { Accept: "application/json" },
      signal: request.signal,
    });
    if (!Array.isArray(data?.data)) throw new Error("Invalid course recommendations response");
    return { courses: data.data };
  } catch (error) {
    if (request.signal.aborted) throw error;
    return { errorCode: error.response?.status ?? 500 };
  }
}
