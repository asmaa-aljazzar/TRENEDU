import { getPaymentResource as getResource } from "../payments/paymentView.js";

export function ownedCourse(courses, selected) {
  return selected === null
    ? courses[0]
    : courses.find((course) => String(course.id) === selected);
}

export async function fetchReportOptions(path, signal) {
  const options = [];
  for (let page = 1; ; page += 1) {
    const { data, meta } = await getResource(path, signal, { page, per_page: 100 });
    options.push(...data);
    if (page >= meta.last_page) return options;
  }
}

export async function fetchInstructorReporting(signal) {
  const { data: user } = await getResource("/api/user", signal);
  if (user.role !== "instructor") {
    throw { status: 403, message: "Only instructors can view these reports." };
  }

  const [{ data: dashboard }, courses] = await Promise.all([
    getResource("/api/instructor/dashboard", signal),
    fetchReportOptions("/api/instructor/courses", signal),
  ]);
  return { dashboard, courses };
}
