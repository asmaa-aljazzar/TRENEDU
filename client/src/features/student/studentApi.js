import api from "../../api";

export async function loadLearnerAccount(signal) {
  const { data } = await api.get("/user", { signal });
  if (!data?.data?.role) throw new Error("The API did not return an account. Check the Laravel API URL.");
  if (!["student", "instructor"].includes(data.data.role)) throw new Error("This page is available to learners only.");
  return data.data;
}

export async function loadStudentDashboard(signal) {
  const { data } = await api.get("/student/dashboard", {
    params: { course_limit: 50, task_limit: 50 }, signal,
  });
  return data;
}
