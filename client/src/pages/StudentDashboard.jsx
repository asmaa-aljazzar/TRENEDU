import { useState } from "react";
import DashboardSidebar from "../components/student/StudentDashboard/DashboardSidebar";
import DashboardHeader from "../components/student/StudentDashboard/DashboardHeader";
import DashboardStats from "../components/student/StudentDashboard/DashboardStats";
import LearningActivityChart from "../components/student/StudentDashboard/LearningActivityChart";
import UpcomingClasses from "../components/student/StudentDashboard/UpcomingClasses";
import AssignmentBreakdown from "../components/student/StudentDashboard/AssignmentBreakdown";
import ContinueLearning from "../components/student/StudentDashboard/ContinueLearning";
import "./StudentDashboard.css";

export default function StudentDashboard() {
  const [query, setQuery] = useState("");
  const [courseFilter, setCourseFilter] = useState("all");

  function showCompletedCourses() {
    setQuery("");
    setCourseFilter("completed");
  }

  return (
    <div className="student-dashboard" id="dashboard">
      <a className="dashboard-skip" href="#dashboard-content">Skip to dashboard content</a>
      <DashboardSidebar studentName="Lina Haddad" />
      <main className="dashboard-content" id="dashboard-content" tabIndex={-1}>
        <DashboardHeader firstName="Lina" query={query} onQueryChange={setQuery} />
        <DashboardStats onShowCompleted={showCompletedCourses} />
        <div className="dashboard-overview">
          <LearningActivityChart />
          <div className="dashboard-overview-side">
            <UpcomingClasses />
            <AssignmentBreakdown />
          </div>
        </div>
        <ContinueLearning query={query} filter={courseFilter} onFilterChange={setCourseFilter} />
      </main>
    </div>
  );
}
