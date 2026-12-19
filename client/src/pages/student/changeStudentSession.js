import { sessionRequest } from "../../services/api";

export async function changeStudentSession({ request }) {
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
