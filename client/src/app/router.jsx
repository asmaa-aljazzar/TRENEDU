import { createBrowserRouter } from "react-router-dom";
import App from "../App";
import ShowAllCourses from "../pages/student/ShowAllCourses";
import CoursePerformance from "../pages/instructor/CoursePerformance";
import EnrolledStudents from "../pages/instructor/EnrolledStudents";
import { loadEnrolledStudents } from "../pages/instructor/loadEnrolledStudents";

export const router = createBrowserRouter([
    {
        path: "/",
        element: <App />,
        children: [
            {
                path: "instructor/enrolled-students",
                element: <EnrolledStudents />,
                loader: loadEnrolledStudents,
                hydrateFallbackElement: <p role="status">Loading enrollments…</p>,
            },
            {
                path: "instructor/course-performance",
                element: <CoursePerformance />,
            },
            {
                path: "courses",
                element: <ShowAllCourses />,
            },
            {
                index: true,
                element: <h1>TRENEDU</h1>,
            },
        ],
    },
  {
        path: "*",
        element: <h1>404 — Page not found</h1>,
    },
]);
