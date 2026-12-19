import api, { sessionRequest } from "../../api";

function readId(query, name) {
  const id = Number(query.get(name));
  return Number.isSafeInteger(id) && id > 0 ? id : undefined;
}

async function readPages(path, signal) {
  const rows = [];
  let page = 1;
  let lastPage;
  do {
    const { data } = await api.get(path, {
      params: { page, per_page: 100 },
      headers: { Accept: "application/json" },
      signal,
    });
    if (!Array.isArray(data?.data) || !Number.isSafeInteger(data.meta?.last_page)) {
      throw new Error("Invalid course materials response");
    }
    rows.push(...data.data);
    lastPage = data.meta.last_page;
    page += 1;
  } while (page <= lastPage);
  return rows;
}

export async function loadCourseMaterials({ request }) {
  const query = new URL(request.url).searchParams;
  const { signal } = request;

  try {
    const enrollments = await readPages("/student/enrollments", signal);
    const courses = enrollments
      .filter(row => ["active", "completed"].includes(row.status) && !row.revoked_at
        && row.course?.status === "published" && !row.course.deleted)
      .map(row => row.course);
    const courseId = readId(query, "course") ?? courses[0]?.id;
    if (!courseId) return { courses };

    const lessonsPath = `/student/courses/${courseId}/lessons`;
    const lessons = await readPages(lessonsPath, signal);
    const lessonId = readId(query, "lesson") ?? lessons[0]?.id;
    const resources = lessonId ? await readPages(`${lessonsPath}/${lessonId}/resources`, signal) : [];
    return { courses, courseId, lessons, lessonId, resources };
  } catch (error) {
    if (signal.aborted) throw error;
    return { errorCode: error.response?.status ?? 500 };
  }
}

export async function changeMaterialsSession({ request }) {
  const form = await request.formData();
  const signingOut = form.get("intent") === "logout";
  try {
    await sessionRequest("sanctum/csrf-cookie");
    if (signingOut) {
      await sessionRequest("logout");
    } else {
      await sessionRequest("login", { email: form.get("email"), password: form.get("password") });
    }
    return { message: "" };
  } catch (error) {
    if (signingOut) return { message: "Sign-out failed. Please try again." };
    return { message: error.response?.status === 422
      ? "Check your email and password."
      : "Sign-in failed. Please try again." };
  }
}
