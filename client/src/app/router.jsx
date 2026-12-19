import { createBrowserRouter, Navigate } from "react-router-dom";
import App from "./App";
import StudentDashboard from "../pages/StudentDashboard";
import StudentProfile from "../pages/StudentProfile";

import { PublicLayout } from "../layouts/public/PublicLayout";
import { Studio } from "../layouts/Studio";
import StudentLayout from "../layouts/student/StudentLayout";

import { Home } from "../pages/public/Home";
import { Directory } from "../pages/public/Directory";
import { PublicProfile } from "../pages/public/PublicProfile";
import { CatalogEntry } from "../pages/public/CatalogEntry";
import { CourseEntry } from "../pages/public/CourseEntry";
import { Login } from "../pages/public/Login";
import BrowseCategories from "../pages/public/BrowseCategories";
import { loadCategories } from "../pages/public/loadCategories";
import CourseSearchResults from "../pages/public/CourseSearchResults";
import { loadCourseSearch } from "../pages/public/loadCourseSearch";

import CoursePerformance from "../pages/instructor/CoursePerformance";
import EnrolledStudents from "../pages/instructor/EnrolledStudents";
import { loadEnrolledStudents } from "../pages/instructor/loadEnrolledStudents";
import { InstructorProfile } from "../pages/instructor/InstructorProfile";
import { QuizStudio } from "../pages/instructor/QuizStudio";
import { Assessment } from "../pages/instructor/Assessment";
import { SubmissionQueue } from "../pages/instructor/SubmissionQueue";
import { GradeSubmission } from "../pages/instructor/GradeSubmission";

import CourseMaterials from "../pages/student/CourseMaterials";
import { loadCourseMaterials } from "../pages/student/loadCourseMaterials";
import CourseProgress from "../pages/student/CourseProgress";
import { loadCourseProgress } from "../pages/student/loadCourseProgress";
import CourseRecommendations from "../pages/student/CourseRecommendations";
import { loadCourseRecommendations } from "../pages/student/loadCourseRecommendations";
import { changeStudentSession } from "../pages/student/changeStudentSession";

import Payment from "../pages/Payment";
import CheckoutResult from "../pages/CheckoutResult";
import StudentPaymentHistory from "../pages/StudentPaymentHistory";
import AdminTransactions from "../pages/AdminTransactions";
import AdminTransaction from "../pages/AdminTransaction";
import InstructorAnalytics from "../pages/InstructorAnalytics";

const notFound = (
  <main className="container">
    <h1>Page not found</h1>
  </main>
);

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
        element: <PublicLayout />,
        children: [
          { index: true, element: <Home /> },
          { path: "instructors", element: <Directory /> },
          { path: "instructors/:id", element: <PublicProfile /> },
          {
            path: "categories",
            element: <BrowseCategories />,
            loader: loadCategories,
            hydrateFallbackElement: <p role="status">Loading categories…</p>,
          },
          { path: "courses", element: <CatalogEntry /> },
          {
            path: "courses/search",
            element: <CourseSearchResults />,
            loader: loadCourseSearch,
            hydrateFallbackElement: <p role="status">Searching courses…</p>,
          },
          { path: "courses/:slug", element: <CourseEntry /> },
          { path: "login", element: <Login /> },
          { path: "courses/:slug/checkout", element: <Payment /> },
          { path: "checkout/success", element: <CheckoutResult /> },
          { path: "checkout/cancel", element: <CheckoutResult cancelled /> },
          { path: "student/payment-history", element: <StudentPaymentHistory /> },
          { path: "admin/transactions", element: <AdminTransactions /> },
          { path: "admin/transactions/:orderId", element: <AdminTransaction /> },
        ],
      },
      {
        path: "instructor",
        element: <Studio />,
        children: [
          { index: true, ...enrolledStudentsRoute },
          { path: "enrolled-students", ...enrolledStudentsRoute },
          { path: "course-performance", element: <CoursePerformance /> },
          { path: "analytics", element: <InstructorAnalytics /> },
          { path: "profile", element: <InstructorProfile /> },
          { path: "quizzes", element: <QuizStudio /> },
          { path: "quizzes/:course/:lesson/:task", element: <Assessment /> },
          { path: "submissions", element: <SubmissionQueue /> },
          {
            path: "submissions/:course/:lesson/:task",
            element: <SubmissionQueue />,
          },
          {
            path: "submissions/:course/:lesson/:task/:submission",
            element: <GradeSubmission />,
          },
        ],
      },
      { path: "student/dashboard", element: <StudentDashboard /> },
      { path: "student/profile", element: <StudentProfile /> },
      {
        path: "student",
        element: <StudentLayout />,
        children: [
          { index: true, element: <Navigate to="course-progress" replace /> },
          {
            path: "course-materials",
            element: <CourseMaterials />,
            loader: loadCourseMaterials,
            action: changeStudentSession,
            hydrateFallbackElement: (
              <p role="status">Loading course materials…</p>
            ),
          },
          {
            path: "course-progress",
            element: <CourseProgress />,
            loader: loadCourseProgress,
            action: changeStudentSession,
            hydrateFallbackElement: <p role="status">Loading course progress…</p>,
          },
          {
            path: "course-recommendations",
            element: <CourseRecommendations />,
            loader: loadCourseRecommendations,
            action: changeStudentSession,
            hydrateFallbackElement: <p role="status">Loading recommendations…</p>,
          },
          {
            path: "courses/:courseId/lessons/:lessonId",
            lazy: async () => ({ Component: (await import("../pages/student/lesson/LessonPage")).default }),
            hydrateFallbackElement: <main className="container"><p role="status">Loading lesson…</p></main>,
          },
        ],
      },
      { path: "*", element: notFound },
    ],
  },
]);
