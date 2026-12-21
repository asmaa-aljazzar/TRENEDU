import { dashboardClass } from "../../pages/student/dashboardStyles";
import { matchPath, Navigate, Outlet, useLocation } from "react-router-dom";
import StudentNavbar from "../../components/student/StudentDashboard/StudentNavbar";
import StudentDataState from "../../components/student/StudentDataState/StudentDataState";
import WorkspaceSidebar from "../../components/shared/WorkspaceSidebar";
import { loadLearnerAccount } from "../../features/student/studentApi";
import useStudentData from "../../features/student/useStudentData";
import { instructorLinks } from "../instructorNavigation";

const instructorLearnerPaths = [
  "/student/browse/*",
  "/student/payment-history",
  "/student/my-courses",
  "/student/courses/:courseKey/lessons/:lessonKey/*",
];

export default function StudentLayout() {
  const { pathname } = useLocation();
  const { data: profile, setData: setProfile, error, retry } = useStudentData(loadLearnerAccount);
  const instructor = profile?.role === "instructor";

  if (instructor && !instructorLearnerPaths.some(path => matchPath(path, pathname))) {
    return <Navigate replace to="/instructor/analytics" />;
  }

  return (
    <div className={dashboardClass(instructor ? "student-layout studio instructor-learning-layout" : "student-layout")}>
      <a className={dashboardClass("button secondary dashboard-skip")} href="#student-content">Skip to student content</a>
      {instructor
        ? <WorkspaceSidebar label="Instructor workspace" name={profile.name} links={instructorLinks} compact />
        : profile && <StudentNavbar studentName={profile.name} role={profile.role} />}
      <div className="min-w-0" id="student-content" tabIndex={-1}>
        {profile ? <Outlet context={{ profile, setProfile }} /> :
          <main className={dashboardClass("dashboard-content")}><StudentDataState error={error} retry={retry} /></main>}
      </div>
    </div>
  );
}
