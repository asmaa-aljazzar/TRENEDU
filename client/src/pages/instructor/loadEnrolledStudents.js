import api from "../../services/api";

function positiveInteger(value, fallback) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : fallback;
}

export async function loadEnrolledStudents({ request }) {
  const query = new URL(request.url).searchParams;
  const coursePage = positiveInteger(query.get("coursePage"), 1);
  const rosterPage = positiveInteger(query.get("page"), 1);
  const requestedStatus = query.get("status");
  const status = ["active", "completed", "revoked"].includes(requestedStatus) ? requestedStatus : "";
  const config = { signal: request.signal, headers: { Accept: "application/json" } };

  try {
    const { data: courses } = await api.get("/instructor/courses", {
      ...config,
      params: { page: coursePage, per_page: 25 },
    });
    if (!Array.isArray(courses?.data) || !courses.meta) return { errorCode: 500 };
    const courseId = positiveInteger(query.get("course"), courses.data[0]?.id);
    if (!courseId) return { courses };

    const { data: roster } = await api.get(`/instructor/courses/${courseId}/enrollments`, {
      ...config,
      params: { page: rosterPage, per_page: 15, status: status || undefined },
    });
    if (!Array.isArray(roster?.data) || !roster.meta) return { errorCode: 500 };
    return { courses, roster, courseId, status };
  } catch (error) {
    if (request.signal.aborted) throw error;
    return { errorCode: error.response?.status ?? 500 };
  }
}
