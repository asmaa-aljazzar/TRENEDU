import { createBrowserRouter, Navigate } from "react-router-dom";
import App from "../App";
import StudentDashboard from "../pages/StudentDashboard";
import StudentProfile from "../pages/StudentProfile";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      { index: true, element: <Navigate to="/student/dashboard" replace /> },
      { path: "student/dashboard", element: <StudentDashboard /> },
      { path: "student/profile", element: <StudentProfile /> },
    ],
  },
  { path: "*", element: <h1>404 — Page not found</h1> },
]);
