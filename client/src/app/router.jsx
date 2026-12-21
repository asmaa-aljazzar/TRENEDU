import { createBrowserRouter, Navigate } from "react-router-dom";
import App from "./App";
import LoadingState from "../components/shared/loading/LoadingState";
import StudentDashboard from "../pages/student/StudentDashboard";
import StudentProfile from "../pages/student/StudentProfile";

import { PublicLayout } from "../layouts/public/PublicLayout";
import { AuthLayout } from "../layouts/public/AuthLayout";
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
import { catalogPageClass } from "../features/courses/catalogStyles";

import CoursePerformance from "../pages/instructor/CoursePerformance";
import EnrolledStudents from "../pages/instructor/EnrolledStudents";
import { loadEnrolledStudents } from "../pages/instructor/loadEnrolledStudents";
import { InstructorProfile } from "../pages/instructor/InstructorProfile";
import { QuizStudio } from "../pages/instructor/QuizStudio";
import InstructorCourses from "../pages/instructor/InstructorCourses";
import InstructorBilling from "../pages/instructor/InstructorBilling";
import InstructorPayouts from "../pages/instructor/InstructorPayouts";
import { Assessment } from "../pages/instructor/Assessment";
import { SubmissionQueue } from "../pages/instructor/SubmissionQueue";
import { GradeSubmission } from "../pages/instructor/GradeSubmission";

import MyCourses from "../pages/student/MyCourses";
import CourseProgress from "../pages/student/CourseProgress";
import { loadCourseProgress } from "../pages/student/loadCourseProgress";
import { learnerResourcePageClass } from "../pages/student/learnerResourceStyles";
import CourseRecommendations from "../pages/student/CourseRecommendations";
import catalogStyles from "../pages/public/catalogEntryStyles";
import { loadCourseRecommendations } from "../pages/student/loadCourseRecommendations";
import StudentAssessment from "../pages/student/StudentAssessment";
import StudentAssignments from "../pages/student/StudentAssignments";
import StudentReviews from "../pages/student/StudentReviews";
import StudentLessonRoute from "../pages/student/lesson/StudentLessonRoute";
import { loadStudentLesson } from "../pages/student/lesson/loadStudentLesson";

import Payment from "../pages/public/Payment";
import CheckoutResult from "../pages/public/CheckoutResult";
import StudentPaymentHistory from "../pages/student/StudentPaymentHistory";
import AdminTransactions from "../pages/admin/AdminTransactions";
import AdminTransaction from "../pages/admin/AdminTransaction";
import AdminDashboard from "../pages/admin/AdminDashboard";
import AdminUsers from "../pages/admin/AdminUsers";
import AdminInstructorApprovals from "../pages/admin/AdminInstructorApprovals";
import AdminCourseApprovals from "../pages/admin/AdminCourseApprovals";
import AdminCategories from "../pages/admin/AdminCategories";
import InstructorAnalytics from "../pages/instructor/InstructorAnalytics";

const notFound = (
  <main className="container">
    <h1>Page not found</h1>
  </main>
);

const enrolledStudentsRoute = {
  element: <EnrolledStudents />,
  loader: loadEnrolledStudents,
  hydrateFallbackElement: <section className="enrolled-students"><LoadingState label="Loading enrollments…" variant="table" /></section>,
};

export const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: "login", element: <Login /> },
          { path: "register", element: <StudentAccount key="register" action="register" /> },
        ],
      },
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
            hydrateFallbackElement: <section className="browse-categories"><LoadingState label="Loading categories…" variant="cards" /></section>,
          },
          { path: "courses", element: <CatalogEntry /> },
          {
            path: "courses/search",
            element: <CourseSearchResults />,
            loader: loadCourseSearch,
            hydrateFallbackElement: <section className={catalogPageClass}><LoadingState label="Searching courses…" variant="cards" /></section>,
          },
          { path: "courses/:slug", element: <CourseEntry /> },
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
          { path: "users", element: <AdminUsers /> },
          { path: "instructor-approvals", element: <AdminInstructorApprovals /> },
          { path: "course-approvals", element: <AdminCourseApprovals /> },
          { path: "categories", element: <AdminCategories /> },
          { path: "transactions", element: <AdminTransactions /> },
          { path: "transactions/:orderId", element: <AdminTransaction /> },
        ],
      },
      {
        path: "instructor",
        element: <Studio />,
        children: [
          { index: true, element: <Navigate to="analytics" replace /> },
          { path: "enrolled-students", ...enrolledStudentsRoute },
          { path: "course-performance", element: <CoursePerformance /> },
          { path: "analytics", element: <InstructorAnalytics /> },
          { path: "profile", element: <InstructorProfile /> },
          { path: "billing", element: <InstructorBilling /> },
          { path: "payouts", element: <InstructorPayouts /> },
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
      {
        path: "student",
        element: <StudentLayout />,
        children: [
          { index: true, element: <Navigate to="dashboard" replace /> },
          { path: "dashboard", element: <StudentDashboard /> },
          { path: "profile", element: <StudentProfile /> },
          { path: "payment-history", element: <main><StudentPaymentHistory /></main> },
          { path: "browse", element: <main><CatalogEntry catalogPath="/student/browse" /></main> },
          { path: "browse/:slug", element: <main><CourseEntry catalogPath="/student/browse" /></main> },
          { path: "browse/:slug/checkout", element: <main><Payment catalogPath="/student/browse" /></main> },
          { path: "my-courses", element: <MyCourses /> },
          { path: "courses/:courseId/certificate", lazy: async () => ({ Component: (await import("../pages/student/Certificate")).default }) },
          { path: "assignments", element: <StudentAssignments /> },
          { path: "my-reviews", element: <StudentReviews /> },
          { path: "course-materials", element: <Navigate to="/student/my-courses" replace /> },
          {
            path: "course-progress",
            element: <CourseProgress />,
            loader: loadCourseProgress,
            hydrateFallbackElement: <main className={learnerResourcePageClass}><LoadingState label="Loading course progress…" /></main>,
          },
          {
            path: "course-recommendations",
            element: <CourseRecommendations />,
            loader: loadCourseRecommendations,
            hydrateFallbackElement: <main className={catalogStyles.page}><LoadingState label="Loading recommendations…" variant="cards" /></main>,
          },
          {
            path: "courses/:courseKey/lessons/:lessonKey",
            element: <StudentLessonRoute />,
            loader: loadStudentLesson,
            hydrateFallbackElement: <main className="container"><LoadingState label="Loading lesson…" /></main>,
            children: [
              { index: true, lazy: async () => ({ Component: (await import("../pages/student/lesson/LessonPage")).default }) },
              { path: "tasks/:taskId", element: <StudentAssessment /> },
            ],
          },
        ],
      },
      { path: "*", element: notFound },
    ],
  },
]);
