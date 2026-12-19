import { getPaymentResource as getResource } from "../payments/paymentView.js";
import { allPages } from "../../services/api.js";

export function ownedCourse(courses, selected) {
  return selected === null
    ? courses[0]
    : courses.find((course) => String(course.id) === selected);
}

export async function fetchInstructorReporting(signal) {
  try {
    const [{ data: dashboard }, courses] = await Promise.all([
      getResource("/instructor/dashboard", signal),
      allPages("/instructor/courses", signal),
    ]);
    return { dashboard, courses };
  } catch (error) {
    if (error.response?.status !== 403) throw error;
    throw Object.assign(new Error("An active, approved instructor account is required."), { status: 403 });
  }
}
