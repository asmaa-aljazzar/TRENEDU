import { createBrowserRouter } from "react-router-dom";
import App from "../App";
import ShowAllCourses from "../pages/student/ShowAllCourses";
import { loadBrowseCourses } from "../pages/student/loadBrowseCourses";
import CoursePerformance from "../pages/instructor/CoursePerformance";
import EnrolledStudents from "../pages/instructor/EnrolledStudents";
import { loadEnrolledStudents } from "../pages/instructor/loadEnrolledStudents";
import BrowseCategories from "../pages/public/BrowseCategories";
import { loadCategories } from "../pages/public/loadCategories";
import CourseDetails from "../pages/public/CourseDetails";
import { loadCourseDetails } from "../pages/public/loadCourseDetails";
import CourseSearchResults from "../pages/public/CourseSearchResults";
import { loadCourseSearch } from "../pages/public/loadCourseSearch";
import CourseMaterials from "../pages/student/CourseMaterials";
import { changeMaterialsSession, loadCourseMaterials } from "../pages/student/loadCourseMaterials";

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
                path: "student/course-materials",
                element: <CourseMaterials />,
                loader: loadCourseMaterials,
                action: changeMaterialsSession,
                hydrateFallbackElement: <p role="status">Loading course materials…</p>,
            },
            {
                path: "courses",
                element: <ShowAllCourses />,
                loader: loadBrowseCourses,
                hydrateFallbackElement: <p role="status">Loading courses…</p>,
            },
            {
                path: "courses/search",
                element: <CourseSearchResults />,
                loader: loadCourseSearch,
                hydrateFallbackElement: <p role="status">Searching courses…</p>,
            },
            {
                path: "courses/:slug",
                element: <CourseDetails />,
                loader: loadCourseDetails,
                hydrateFallbackElement: <p role="status">Loading course details…</p>,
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
