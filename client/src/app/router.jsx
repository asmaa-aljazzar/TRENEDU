import { createBrowserRouter } from "react-router-dom";
import App from "./App";
import { PublicLayout } from "../layouts/PublicLayout";
import { Studio } from "../layouts/Studio";

import { Home } from "../pages/public/Home";
import { Directory } from "../pages/public/Directory";
import { PublicProfile } from "../pages/public/PublicProfile";
import { CatalogEntry } from "../pages/public/CatalogEntry";
import { CourseEntry } from "../pages/public/CourseEntry";
import { Login } from "../pages/public/Login";

import { InstructorProfile } from "../pages/instructor/InstructorProfile";
import { QuizStudio } from "../pages/instructor/QuizStudio";
import { Assessment } from "../pages/instructor/Assessment";
import { SubmissionQueue } from "../pages/instructor/SubmissionQueue";
import { GradeSubmission } from "../pages/instructor/GradeSubmission";
import LessonPage from "../pages/student/lesson/LessonPage";

import Payment from "../pages/Payment";
import CheckoutResult from "../pages/CheckoutResult";
import StudentPaymentHistory from "../pages/StudentPaymentHistory";
import AdminTransactions from "../pages/AdminTransactions";
import AdminTransaction from "../pages/AdminTransaction";
import InstructorAnalytics from "../pages/InstructorAnalytics";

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
          { path: "courses/:slug/checkout", element: <Payment /> },
          { path: "checkout/success", element: <CheckoutResult /> },
          { path: "checkout/cancel", element: <CheckoutResult cancelled /> },
          { path: "student/payment-history", element: <StudentPaymentHistory /> },
          { path: "admin/transactions", element: <AdminTransactions /> },
          { path: "admin/transactions/:orderId", element: <AdminTransaction /> },
          { path: "instructor/analytics", element: <InstructorAnalytics /> },
          {
            path: "*",
            element: <div className="container"><h1>Page not found</h1></div>,
          },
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
          {
            path: "submissions/:course/:lesson/:task/:submission",
            element: <GradeSubmission />,
          },
        ],
      },
      {
        path: "student/courses/:courseId/lessons/:lessonId",
        element: <LessonPage />,
      },
    ],
  },
]);