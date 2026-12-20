import api from "../../services/api";

export function readPositiveId(query, name) {
  const id = Number(query.get(name));
  return Number.isSafeInteger(id) && id > 0 ? id : undefined;
}

export async function readStudentPages(path, signal) {
  const items = [];
  let page = 1;
  let lastPage;
  let summary;
  do {
    const { data } = await api.get(path, {
      params: { page, per_page: 100 },
      headers: { Accept: "application/json" },
      signal,
    });
    if (!Array.isArray(data?.data) || !Number.isSafeInteger(data.meta?.last_page)) {
      throw new Error("Invalid student course response");
    }
    if (page === 1) summary = data.summary;
    items.push(...data.data);
    lastPage = data.meta.last_page;
    page += 1;
  } while (page <= lastPage);
  return { items, summary };
}

export async function readActiveEnrollments(signal) {
  const { items } = await readStudentPages("/student/enrollments", signal);
  return items.filter(row => ["active", "completed"].includes(row.status) && !row.revoked_at
    && row.course?.status === "published" && !row.course.deleted);
}

export async function readEnrolledCourses(signal) {
  const enrollments = await readActiveEnrollments(signal);
  return enrollments.map(row => row.course);
}
