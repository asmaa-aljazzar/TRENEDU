import api from "../../api";

export async function loadStudentProfile(signal) {
  const { data } = await api.get("/user", { signal });
  if (!data?.data?.role) throw new Error("The API did not return an account. Check the Laravel API URL.");
  if (data.data.role !== "student") throw new Error("This page is available to students only.");
  return data.data;
}

export async function loadStudentDashboard(signal) {
  const profile = await loadStudentProfile(signal);
  const { data } = await api.get("/student/dashboard", {
    params: { course_limit: 50, task_limit: 10 }, signal,
  });
  return { profile, ...data };
}
