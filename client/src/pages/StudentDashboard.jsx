import { useState } from "react";
import DashboardSidebar from "../components/student/StudentDashboard/DashboardSidebar";
import DashboardHeader from "../components/student/StudentDashboard/DashboardHeader";
import DashboardStats from "../components/student/StudentDashboard/DashboardStats";
import LearningActivityChart from "../components/student/StudentDashboard/LearningActivityChart";
import UpcomingClasses from "../components/student/StudentDashboard/UpcomingClasses";
import AssignmentBreakdown from "../components/student/StudentDashboard/AssignmentBreakdown";
import ContinueLearning from "../components/student/StudentDashboard/ContinueLearning";
import StudentDataState from "../components/student/StudentDataState";
import { loadStudentDashboard } from "../features/student/studentApi";
import useStudentData from "../features/student/useStudentData";
import "./StudentDashboard.css";
import "./StudentProfile.css";

export default function StudentDashboard() {
  const [query, setQuery] = useState("");
  const [courseFilter, setCourseFilter] = useState("all");
  const { data: dashboard, error, retry } = useStudentData(loadStudentDashboard);

  function showCompletedCourses() {
    setQuery("");
    setCourseFilter("completed");
  }

  return (
    <div className="student-dashboard" id="dashboard">
      <a className="dashboard-skip" href="#dashboard-content">Skip to dashboard content</a>
      <DashboardSidebar studentName={dashboard?.profile.name} />
      <main className="dashboard-content" id="dashboard-content" tabIndex={-1}>
        {dashboard ? (
          <>
            <DashboardHeader firstName={dashboard.profile.name.trim().split(/\s+/)[0]}
              date={dashboard.meta.as_of} query={query} onQueryChange={setQuery} />
            <DashboardStats meta={dashboard.meta} onShowCompleted={showCompletedCourses} />
            <div className="dashboard-overview">
              <LearningActivityChart activity={dashboard.meta.learning_activity} />
              <div className="dashboard-overview-side">
                <UpcomingClasses tasks={dashboard.data.upcoming_tasks} />
                <AssignmentBreakdown counts={dashboard.meta.assignment_counts} />
              </div>
            </div>
            <ContinueLearning courses={dashboard.data.enrolled_courses} total={dashboard.meta.enrolled_courses_total}
              query={query} filter={courseFilter} onFilterChange={setCourseFilter} />
          </>
        ) : (
          <>
            <header className="dashboard-welcome"><h1>Student Dashboard</h1></header>
            <StudentDataState error={error} retry={retry} />
          </>
        )}
      </main>
    </div>
  );
}
