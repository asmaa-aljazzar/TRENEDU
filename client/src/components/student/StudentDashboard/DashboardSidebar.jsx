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
  const onDashboard = currentPage === "dashboard";
  const initials = studentName?.trim().split(/\s+/).slice(0, 2)
    .map((name) => Array.from(name)[0]).join("").toUpperCase();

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
        </ul>
      </nav>

      {studentName && (
        <div className="sidebar-profile">
          <span className="sidebar-avatar" aria-hidden="true">{initials}</span>
          <span>
            <strong>{studentName}</strong>
            <small>Student</small>
          </span>
        </div>
      )}
    </aside>
  );
}
