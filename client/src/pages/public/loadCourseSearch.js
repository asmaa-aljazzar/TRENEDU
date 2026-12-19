import api from "../../services/api";

export async function loadCourseSearch({ request }) {
  const query = new URL(request.url).searchParams;
  const term = (query.get("q") ?? "").trim();
  if (!term) return { term };
  if (term.length > 100) return { term, invalidTerm: true };

  const page = Number(query.get("page"));
  try {
    const { data } = await api.get("/courses", {
      params: { search: term, page: Number.isSafeInteger(page) && page > 0 ? page : 1, per_page: 9 },
      headers: { Accept: "application/json" },
      signal: request.signal,
    });
    if (!Array.isArray(data?.data) || !data.meta) throw new Error("Invalid search response");
    return { term, result: data };
  } catch (error) {
    if (request.signal.aborted) throw error;
    return { term, failed: true };
  }
}
