import { createBrowserRouter } from "react-router-dom";
import App from "../App";
import ShowAllCourses from "../pages/student/ShowAllCourses";
import CoursePerformance from "../pages/instructor/CoursePerformance";
import EnrolledStudents from "../pages/instructor/EnrolledStudents";
import { loadEnrolledStudents } from "../pages/instructor/loadEnrolledStudents";
import BrowseCategories from "../pages/public/BrowseCategories";
import { loadCategories } from "../pages/public/loadCategories";

const notFound = <h1>404 — Page not found</h1>;
const enrolledStudentsRoute = {
    element: <EnrolledStudents />,
    loader: loadEnrolledStudents,
    hydrateFallbackElement: <p role="status">Loading enrollments…</p>,
};

export const router = createBrowserRouter([
    {
        path: "/",
        element: <App />,
        children: [
            {
                path: "categories",
                element: <BrowseCategories />,
                loader: loadCategories,
                hydrateFallbackElement: <p role="status">Loading categories…</p>,
            },
            {
                path: "instructor",
                children: [
                    { index: true, ...enrolledStudentsRoute },
                    { path: "enrolled-students", ...enrolledStudentsRoute },
                    {
                        path: "course-performance",
                        element: <CoursePerformance />,
                    },
                ],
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
        element: notFound,
    },
]);
