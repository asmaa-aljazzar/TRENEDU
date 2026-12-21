import { dashboardClass } from "../../../pages/student/dashboardStyles";
import { Link } from "react-router-dom";
import DashboardIcon from "../StudentDashboard/DashboardIcon";

export default function ProfileHeader() {
  return (
    <header className={dashboardClass("dashboard-welcome border-b border-[var(--dashboard-line)] pt-2 pb-5 max-[720px]:pb-[15px]")}>
      <Link className="button secondary mb-[18px] max-[720px]:mb-3 [&_svg]:rotate-180" to="/student/dashboard">
        <DashboardIcon name="arrow" size={16} />
        Back to dashboard
      </Link>
      <h1>Student Profile</h1>
      <p>View your account details and manage your learning preferences.</p>
    </header>
  );
}
