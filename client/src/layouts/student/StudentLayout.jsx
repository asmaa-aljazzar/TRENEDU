import { Navigate, Outlet } from "react-router-dom";
import StudentNavbar from "../../components/student/StudentDashboard/StudentNavbar";
import StudentDataState from "../../components/student/StudentDataState";
import { loadLearnerAccount } from "../../features/student/studentApi";
import useStudentData from "../../features/student/useStudentData";
import "../../pages/StudentDashboard.css";
import "./StudentLayout.css";

export default function StudentLayout() {
  const { data: profile, setData: setProfile, error, retry } = useStudentData(loadLearnerAccount);

  if (profile?.role === "instructor") return <Navigate replace to="/instructor/analytics" />;

  return (
    <div className="student-layout">
      <a className="button secondary dashboard-skip" href="#student-content">Skip to student content</a>
      {profile && <StudentNavbar studentName={profile.name} role={profile.role} />}
      <div className="student-layout__content" id="student-content" tabIndex={-1}>
        {profile ? <Outlet context={{ profile, setProfile }} /> :
          <main className="dashboard-content"><StudentDataState error={error} retry={retry} /></main>}
      </div>
    </div>
  );
}
