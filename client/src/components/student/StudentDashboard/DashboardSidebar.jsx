import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { sessionRequest } from "../../../services/api";
import DashboardIcon from "./DashboardIcon";

const dashboardPath = "/student/dashboard";
const navigation = [
  { label: "Dashboard", href: "#dashboard", icon: "dashboard" },
  { label: "My Courses", href: "#my-courses", icon: "courses" },
  { label: "Learning Activity", href: "#activity", icon: "analytics" },
  { label: "Assignments", href: "#assignments", icon: "assignments" },
  { label: "Schedule", href: "#schedule", icon: "calendar" },
];

export default function DashboardSidebar({ studentName, currentPage = "dashboard" }) {
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const navigate = useNavigate();
  const onDashboard = currentPage === "dashboard";
  const initials = studentName?.trim().split(/\s+/).slice(0, 2)
    .map((name) => Array.from(name)[0]).join("").toUpperCase();

  async function logOut() {
    setLoggingOut(true);
    setLogoutError("");

    try {
      await sessionRequest("sanctum/csrf-cookie");
      await sessionRequest("logout");
    } catch {
      setLogoutError("Couldn’t log out. Try again.");
      setLoggingOut(false);
      return;
    }

    navigate("/login", { replace: true });
  }

  return (
    <aside className="dashboard-sidebar">
      <a className="dashboard-brand" href={onDashboard ? "#dashboard" : dashboardPath}
        aria-label="TRENEDU dashboard">
        <span className="dashboard-brand-mark"><DashboardIcon name="focus" size={20} /></span>
        <span>TRENEDU<span className="dashboard-brand-dot">.</span></span>
      </a>

      <nav aria-label="Student workspace">
        <ul className="dashboard-nav">
          {navigation.map(({ label, href, icon }) => (
            <li key={href}>
              <a href={onDashboard ? href : dashboardPath + href}
                aria-current={onDashboard && href === "#dashboard" ? "page" : undefined}>
                <DashboardIcon name={icon} />
                <span>{label}</span>
              </a>
            </li>
          ))}
          <li>
            <a href="/student/profile" aria-current={currentPage === "profile" ? "page" : undefined}>
              <DashboardIcon name="profile" />
              <span>Profile</span>
            </a>
          </li>
          {studentName && <li>
            <Link to="/student/payment-history">
              <DashboardIcon name="payments" />
              <span>Payment history</span>
            </Link>
          </li>}
          {studentName && (
            <>
              <li><Link to="/courses"><DashboardIcon name="courses" /><span>Browse Courses</span></Link></li>
              <li><Link to="/student/course-progress"><DashboardIcon name="analytics" /><span>Course Progress</span></Link></li>
              <li><Link to="/student/payment-history"><span>Payment History</span></Link></li>
            </>
          )}
        </ul>
      </nav>

      {studentName && (
        <details className="sidebar-profile">
          <summary>
            <span className="sidebar-avatar" aria-hidden="true">{initials}</span>
            <span><strong>{studentName}</strong><small>Student</small></span>
          </summary>
          <button type="button" className="dashboard-logout" disabled={loggingOut} onClick={logOut}>
            <DashboardIcon name="logout" />
            <span>{loggingOut ? "Logging out…" : "Log out"}</span>
          </button>
          {logoutError && <p role="alert" className="dashboard-logout-error">{logoutError}</p>}
        </details>
      )}
    </aside>
  );
}
