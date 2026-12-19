import { createBrowserRouter } from "react-router-dom";
import App from "../App";
import StudentDashboard from "../pages/StudentDashboard";
import StudentProfile from "../pages/StudentProfile";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      { index: true, element: <h1>TRENEDU</h1> },
      { path: "student/dashboard", element: <StudentDashboard /> },
      { path: "student/profile", element: <StudentProfile /> },
    ],
  },
  { path: "*", element: <h1>404 — Page not found</h1> },
]);
