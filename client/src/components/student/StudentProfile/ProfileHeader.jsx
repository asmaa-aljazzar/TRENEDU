import { Link } from "react-router-dom";
import DashboardIcon from "../StudentDashboard/DashboardIcon";

export default function ProfileHeader() {
  return (
    <header className="student-profile-heading dashboard-welcome">
      <Link className="button secondary profile-back" to="/student/dashboard">
        <DashboardIcon name="arrow" size={16} />
        Back to dashboard
      </Link>
      <h1>Student Profile</h1>
      <p>View your account details and manage your learning preferences.</p>
    </header>
  );
}
