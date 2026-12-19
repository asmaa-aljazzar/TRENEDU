import { createBrowserRouter, Navigate } from "react-router-dom";
import App from "./App";
import StudentDashboard from "../pages/StudentDashboard";
import StudentProfile from "../pages/StudentProfile";

import { PublicLayout } from "../layouts/public/PublicLayout";
import { Studio } from "../layouts/Studio";
import AdminLayout from "../layouts/AdminLayout";
import StudentLayout from "../layouts/student/StudentLayout";

import { Home } from "../pages/public/Home";
import { Directory } from "../pages/public/Directory";
import { PublicProfile } from "../pages/public/PublicProfile";
import { CatalogEntry } from "../pages/public/CatalogEntry";
import { CourseEntry } from "../pages/public/CourseEntry";
import { Login } from "../pages/public/Login";
import { StudentAccount, VerifyStudentEmail } from "../pages/public/StudentAccount";
import BrowseCategories from "../pages/public/BrowseCategories";
import { loadCategories } from "../pages/public/loadCategories";
import CourseSearchResults from "../pages/public/CourseSearchResults";
import { loadCourseSearch } from "../pages/public/loadCourseSearch";

import CoursePerformance from "../pages/instructor/CoursePerformance";
import EnrolledStudents from "../pages/instructor/EnrolledStudents";
import { loadEnrolledStudents } from "../pages/instructor/loadEnrolledStudents";
import { InstructorProfile } from "../pages/instructor/InstructorProfile";
import { QuizStudio } from "../pages/instructor/QuizStudio";
import InstructorCourses from "../pages/instructor/InstructorCourses";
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
import StudentAssessment from "../pages/student/StudentAssessment";

import Payment from "../pages/Payment";
import CheckoutResult from "../pages/CheckoutResult";
import StudentPaymentHistory from "../pages/StudentPaymentHistory";
import AdminTransactions from "../pages/AdminTransactions";
import AdminTransaction from "../pages/AdminTransaction";
import AdminDashboard from "../pages/AdminDashboard";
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
          { path: "register", element: <StudentAccount key="register" action="register" /> },
          { path: "forgot-password", element: <StudentAccount key="forgot" action="forgot-password" /> },
          { path: "reset-password", element: <StudentAccount key="reset" action="reset-password" /> },
          { path: "verify-email", element: <VerifyStudentEmail /> },
          { path: "email-verified", element: <VerifyStudentEmail /> },
          { path: "courses/:slug/checkout", element: <Payment /> },
          { path: "checkout/success", element: <CheckoutResult /> },
          { path: "checkout/cancel", element: <CheckoutResult cancelled /> },
        ],
      },
      {
        path: "admin",
        element: <AdminLayout />,
        children: [
          { index: true, element: <Navigate to="dashboard" replace /> },
          { path: "dashboard", element: <AdminDashboard /> },
          { path: "transactions", element: <AdminTransactions /> },
          { path: "transactions/:orderId", element: <AdminTransaction /> },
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
          { path: "courses", element: <InstructorCourses /> },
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
          { index: true, element: <Navigate to="dashboard" replace /> },
          { path: "payment-history", element: <StudentPaymentHistory /> },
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
          {
            path: "courses/:courseId/lessons/:lessonId/tasks/:taskId",
            element: <StudentAssessment />,
          },
        ],
      },
      { path: "*", element: notFound },
    ],
  },
]);
