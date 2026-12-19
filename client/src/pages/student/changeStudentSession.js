import { replace } from "react-router-dom";
import { sessionRequest } from "../../services/api";

export async function changeStudentSession() {
  try {
    await sessionRequest("sanctum/csrf-cookie");
    await sessionRequest("logout");
    return replace("/login");
  } catch (error) {
    if (error.response?.status === 401) return replace("/login");
    return { message: "Sign-out failed. Please try again." };
  }
}
