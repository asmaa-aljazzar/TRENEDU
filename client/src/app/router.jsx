import { createBrowserRouter } from "react-router-dom";
import App from "../App";
import LessonPage from "../pages/student/lesson/LessonPage";

export const router = createBrowserRouter([
    {
        path: "/",
        element: <App />,
        children: [
            { index: true, element: <h1>TRENEDU</h1>, },
            {
                path: "student/courses/:courseId/lessons/:lessonId",
                element: <LessonPage />,
            },
        ],
    },
    {
        path: "*",
        element: <h1>404 — Page not found</h1>,
    },
]);
