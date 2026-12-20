import { dashboardClass } from "./dashboardStyles";
import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import DashboardHeader from "../../components/student/StudentDashboard/DashboardHeader";
import DashboardStats from "../../components/student/StudentDashboard/DashboardStats";
import LearningActivityChart from "../../components/student/StudentDashboard/LearningActivityChart";
import UpcomingClasses from "../../components/student/StudentDashboard/UpcomingClasses";
import AssignmentBreakdown from "../../components/student/StudentDashboard/AssignmentBreakdown";
import ContinueLearning from "../../components/student/StudentDashboard/ContinueLearning";
import StudentDataState from "../../components/student/StudentDataState/StudentDataState";
import LoadingState from "../../components/shared/loading/LoadingState";
import { loadStudentDashboard } from "../../features/student/studentApi";
import useStudentData from "../../features/student/useStudentData";

export default function StudentDashboard() {
  const { profile } = useOutletContext();
  if (profile.role !== "student") {
    return <main className={dashboardClass("dashboard-content")}><p role="alert">This page is available to students only.</p></main>;
  }
  return <DashboardContent profile={profile} />;
}

function DashboardContent({ profile }) {
  const [courseFilter, setCourseFilter] = useState("all");
  const { data: dashboard, error, retry } = useStudentData(loadStudentDashboard);

  return (
    <main className={dashboardClass("student-dashboard dashboard-content")} id="dashboard">
      {dashboard ? (
        <>
          <DashboardHeader firstName={profile.name.trim().split(/\s+/)[0]}
            date={dashboard.meta.as_of} />
          <DashboardStats meta={dashboard.meta} />
          <div className={dashboardClass("dashboard-overview")}>
            <LearningActivityChart activity={dashboard.meta.learning_activity} />
            <UpcomingClasses tasks={dashboard.data.upcoming_tasks} />
            <AssignmentBreakdown counts={dashboard.meta.assignment_counts} />
          </div>
          <ContinueLearning courses={dashboard.data.enrolled_courses} total={dashboard.meta.enrolled_courses_total}
            filter={courseFilter} onFilterChange={setCourseFilter} />
        </>
      ) : (
        <>
          <header className={dashboardClass("dashboard-welcome")}><h1>Student Dashboard</h1></header>
          {error ? <StudentDataState error={error} retry={retry} /> : <LoadingState label="Loading student dashboard…" variant="dashboard" />}
        </>
      )}
    </main>
  );
}
