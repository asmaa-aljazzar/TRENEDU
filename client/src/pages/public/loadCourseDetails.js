import api from "../../services/api";

export async function loadCourseDetails({ params, request }) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(params.slug)) return { notFound: true };

  try {
    const { data } = await api.get(`/courses/${params.slug}`, {
      signal: request.signal,
      headers: { Accept: "application/json" },
    });
    if (!data?.data?.title) throw new Error("Invalid course details response");
    return { course: data.data };
  } catch (error) {
    if (request.signal.aborted) throw error;
    return error.response?.status === 404 ? { notFound: true } : { failed: true };
  }
}
