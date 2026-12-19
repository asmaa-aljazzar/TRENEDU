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
import { loadCourseMaterials } from "../pages/student/loadCourseMaterials";
import { changeStudentSession } from "../pages/student/changeStudentSession";
import CourseProgress from "../pages/student/CourseProgress";
import { loadCourseProgress } from "../pages/student/loadCourseProgress";
import CourseRecommendations from "../pages/student/CourseRecommendations";
import { loadCourseRecommendations } from "../pages/student/loadCourseRecommendations";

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
                action: changeStudentSession,
                hydrateFallbackElement: <p role="status">Loading course materials…</p>,
            },
            {
                path: "student/course-progress",
                element: <CourseProgress />,
                loader: loadCourseProgress,
                action: changeStudentSession,
                hydrateFallbackElement: <p role="status">Loading course progress…</p>,
            },
            {
                path: "student/course-recommendations",
                element: <CourseRecommendations />,
                loader: loadCourseRecommendations,
                action: changeStudentSession,
                hydrateFallbackElement: <p role="status">Loading recommendations…</p>,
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
