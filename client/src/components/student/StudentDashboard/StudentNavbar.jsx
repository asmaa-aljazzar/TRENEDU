import { useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { sessionRequest } from "../../../services/api";
import DashboardIcon from "./DashboardIcon";
import LoadingState from "../../shared/loading/LoadingState";

const navigation = [
  { label: "Dashboard", to: "/student/dashboard", icon: "dashboard" },
  { label: "Payment history", to: "/student/payment-history", icon: "payments" },
  { label: "Courses", to: "/student/browse", icon: "courses" },
  { label: "My Courses", to: "/student/my-courses", icon: "courses" },
  { label: "Assignments", to: "/student/assignments", icon: "courses" },
  { label: "Progress", to: "/student/course-progress", icon: "dashboard" },
  { label: "Recommendations", to: "/student/course-recommendations", icon: "courses" },
];

const instructorNavigation = navigation.filter(({ to }) =>
  ["/student/payment-history", "/student/browse", "/student/my-courses"].includes(to),
);

export default function StudentNavbar({ studentName, role = "student" }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef(null);
  const accountMenu = useRef(null);
  const accountToggle = useRef(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const navigate = useNavigate();
  const instructor = role === "instructor";
  const profilePath = instructor ? "/instructor/profile" : "/student/profile";
  const initials = studentName?.trim().split(/\s+/).slice(0, 2)
    .map((name) => Array.from(name)[0]).join("").toUpperCase();

  // Close the mobile navigation and restore focus to its toggle.
  function closeMenu() {
    if (!menuOpen) return;
    setMenuOpen(false);
    menuButton.current?.focus();
  }

  function closeAccountMenu() {
    if (accountMenu.current) accountMenu.current.open = false;
  }

  function dismissMenu(event) {
    if (event.key !== "Escape") return;
    if (accountMenu.current?.open && accountMenu.current.contains(event.target)) {
      closeAccountMenu();
      accountToggle.current?.focus();
      event.preventDefault();
    } else if (event.target.closest("#student-workspace-navigation, .dashboard-menu-toggle")) {
      closeMenu();
    }
  }

  // End the Laravel session before returning to the shared login page.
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
    <header className="student-navbar" onKeyDown={dismissMenu}>
      <Link className="dashboard-brand" to={instructor ? "/instructor/analytics" : "/student/dashboard"} onClick={() => setMenuOpen(false)}
        aria-label="TRENEDU dashboard">
        <span className="dashboard-brand-mark"><DashboardIcon name="focus" size={20} /></span>
        <span>TRENEDU<span className="dashboard-brand-dot">.</span></span>
      </Link>

      <button
        ref={menuButton}
        type="button"
        className="dashboard-menu-toggle"
        aria-label={menuOpen ? "Close student navigation" : "Open student navigation"}
        aria-expanded={menuOpen}
        aria-controls="student-workspace-navigation"
        onClick={() => setMenuOpen((open) => !open)}
      >
        <DashboardIcon name={menuOpen ? "close" : "menu"} size={22} />
      </button>

      <nav id="student-workspace-navigation" aria-label="Student workspace" data-open={menuOpen}>
        <ul className="dashboard-nav">
          {(instructor ? instructorNavigation : navigation).map(({ label, to, icon }) => <li key={to}>
            <NavLink to={to} onClick={closeMenu}><DashboardIcon name={icon} /><span>{label}</span></NavLink>
          </li>)}
          {instructor && <li><NavLink to="/instructor/analytics" onClick={closeMenu}><DashboardIcon name="dashboard" /><span>Back to Studio</span></NavLink></li>}
        </ul>
      </nav>

      {studentName && (
        <div className="sidebar-profile">
          <NavLink className="student-navbar__profile-link" to={profilePath} onClick={closeMenu}>
            <span className="sidebar-avatar" aria-hidden="true">{initials}</span>
            <span><strong>{studentName}</strong><small>{instructor ? "Instructor" : "Student"}</small></span>
          </NavLink>
          <details ref={accountMenu} onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) closeAccountMenu();
          }}>
            <summary ref={accountToggle} aria-label="Account menu" onClick={() => setMenuOpen(false)} />
            <div className="student-navbar__account-menu">
              <NavLink className="student-navbar__profile-option" to={profilePath} onClick={() => {
                closeAccountMenu();
                accountToggle.current?.focus();
              }}>
                <DashboardIcon name="profile" />
                <span>Profile</span>
              </NavLink>
              <button type="button" className="dashboard-logout" disabled={loggingOut} onClick={logOut}>
                <DashboardIcon name="logout" />
                <span>{loggingOut ? "Logging out…" : "Log out"}</span>
              </button>
              {loggingOut && <LoadingState label="Logging out…" compact />}
              {logoutError && <p role="alert" className="dashboard-logout-error">{logoutError}</p>}
            </div>
          </details>
        </div>
      )}
    </header>
  );
}
