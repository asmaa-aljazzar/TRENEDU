import { createBrowserRouter } from "react-router-dom";
import App from "../App";
import { GradeSubmission, SubmissionQueue } from "../Feedback";
import { InstructorProfile, Login, Studio } from "../InstructorPages";
import { CatalogEntry, CourseEntry, Directory, Home, PublicLayout, PublicProfile } from "../PublicPages";
import { Assessment, QuizStudio } from "../QuizStudio";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      {
        element: <PublicLayout />,
        children: [
          { index: true, element: <Home /> },
          { path: "instructors", element: <Directory /> },
          { path: "instructors/:id", element: <PublicProfile /> },
          { path: "courses", element: <CatalogEntry /> },
          { path: "courses/:slug", element: <CourseEntry /> },
          { path: "login", element: <Login /> },
          { path: "*", element: <div className="container"><h1>Page not found</h1></div> },
        ],
      },
      {
        path: "instructor",
        element: <Studio />,
        children: [
          { index: true, element: <InstructorProfile /> },
          { path: "profile", element: <InstructorProfile /> },
          { path: "quizzes", element: <QuizStudio /> },
          { path: "quizzes/:course/:lesson/:task", element: <Assessment /> },
          { path: "submissions", element: <SubmissionQueue /> },
          { path: "submissions/:course/:lesson/:task", element: <SubmissionQueue /> },
          { path: "submissions/:course/:lesson/:task/:submission", element: <GradeSubmission /> },
        ],
      },
    ],
  },
]);
