import { dashboardClass } from "../../../pages/student/dashboardStyles";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { sessionRequest } from "../../../services/api";
import DashboardIcon from "./DashboardIcon";

const exploreLinks = [
  { label: "Browse courses", to: "/student/browse", icon: "courses" },
  { label: "Recommendations", to: "/student/course-recommendations", icon: "courses" },
];

const learningLinks = [
  { label: "My Courses", to: "/student/my-courses", icon: "courses" },
  { label: "Assignments", to: "/student/assignments", icon: "courses" },
  { label: "Progress", to: "/student/course-progress", icon: "dashboard" },
  { label: "My Reviews", to: "/student/my-reviews", icon: "courses" },
];

function NavigationGroup({ label, links, active, onNavigate }) {
  const group = useRef(null);
  return <li>
    <details ref={group} className={dashboardClass("student-navbar__group")} name="learner-navbar-disclosure" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
    }}>
      <summary data-active={active}>
        <DashboardIcon name="courses" />
        <span>{label}</span>
        <span aria-hidden="true">⌄</span>
      </summary>
      <ul className={dashboardClass("student-navbar__group-links")}>
        {links.map(({ label: text, to, icon }) => <li key={to}>
          <NavLink to={to} onClick={() => {
            group.current.querySelector("summary").focus();
            group.current.open = false;
            onNavigate();
          }}><DashboardIcon name={icon} /><span>{text}</span></NavLink>
        </li>)}
      </ul>
    </details>
  </li>;
}

export default function StudentNavbar({ studentName, role = "student" }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef(null);
  const accountMenu = useRef(null);
  const accountToggle = useRef(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const instructor = role === "instructor";
  const isActive = links => links.some(({ to }) => pathname === to || pathname.startsWith(`${to}/`));
  const profilePath = instructor ? "/instructor/profile" : "/student/profile";
  const initials = studentName?.trim().split(/\s+/).slice(0, 2)
    .map((name) => Array.from(name)[0]).join("").toUpperCase();

  useEffect(() => {
    if (!menuOpen) return;
    function closeOnEscape(event) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      setMenuOpen(false);
      menuButton.current?.focus();
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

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
    const disclosure = event.target.closest("details[open]");
    if (disclosure) {
      disclosure.open = false;
      disclosure.querySelector("summary")?.focus();
      event.preventDefault();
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
    <header className={dashboardClass("student-navbar")} onKeyDown={dismissMenu}>
      <Link className={dashboardClass("dashboard-brand")} to="/" onClick={() => setMenuOpen(false)}
        aria-label="TRENEDU home">
        <span className={dashboardClass("dashboard-brand-mark")}><DashboardIcon name="focus" size={20} /></span>
        <span>TRENEDU<span className={dashboardClass("dashboard-brand-dot")}>.</span></span>
      </Link>

      <button
        ref={menuButton}
        type="button"
        className={dashboardClass("dashboard-menu-toggle")}
        aria-label={menuOpen ? "Close student navigation" : "Open student navigation"}
        aria-expanded={menuOpen}
        aria-controls="student-workspace-navigation"
        onClick={() => setMenuOpen((open) => !open)}
      >
        <DashboardIcon name={menuOpen ? "close" : "menu"} size={22} />
      </button>

      <nav className={dashboardClass("student-navbar-nav")} id="student-workspace-navigation" aria-label="Student workspace" data-open={menuOpen}>
        <ul className={dashboardClass("dashboard-nav")}>
          {!instructor && <li><NavLink to="/student/dashboard" onClick={closeMenu}><DashboardIcon name="dashboard" /><span>Dashboard</span></NavLink></li>}
          {instructor ? <>
            <li><NavLink to="/student/browse" onClick={closeMenu}><DashboardIcon name="courses" /><span>Explore courses</span></NavLink></li>
            <li><NavLink to="/student/my-courses" onClick={closeMenu}><DashboardIcon name="courses" /><span>My Courses</span></NavLink></li>
          </> : <>
            <NavigationGroup label="Explore" links={exploreLinks} active={isActive(exploreLinks)} onNavigate={closeMenu} />
            <NavigationGroup label="My Learning" links={learningLinks} active={isActive(learningLinks) || pathname.startsWith("/student/courses/")} onNavigate={closeMenu} />
          </>}
          {instructor && <li><NavLink to="/instructor/analytics" onClick={closeMenu}><DashboardIcon name="dashboard" /><span>Back to Studio</span></NavLink></li>}
        </ul>
      </nav>

      {studentName && (
        <div className={dashboardClass("sidebar-profile")}>
          <NavLink className={dashboardClass("student-navbar__profile-link")} to={profilePath} onClick={closeMenu}>
            <span className={dashboardClass("sidebar-avatar")} aria-hidden="true">{initials}</span>
            <span><strong>{studentName}</strong><small>{instructor ? "Instructor" : "Student"}</small></span>
          </NavLink>
          <details ref={accountMenu} name="learner-navbar-disclosure" onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) closeAccountMenu();
          }}>
            <summary ref={accountToggle} aria-label="Account menu" onClick={() => setMenuOpen(false)}><span aria-hidden="true">⌄</span></summary>
            <div className={dashboardClass("student-navbar__account-menu")}>
              <NavLink className="student-navbar__profile-option" to={profilePath} onClick={() => {
                closeAccountMenu();
                accountToggle.current?.focus();
              }}>
                <DashboardIcon name="profile" />
                <span>Profile</span>
              </NavLink>
              <NavLink className="student-navbar__profile-option" to="/student/payment-history" onClick={() => {
                accountToggle.current?.focus();
                closeAccountMenu();
              }}>
                <DashboardIcon name="payments" />
                <span>Payment history</span>
              </NavLink>
              <button type="button" className={dashboardClass("dashboard-logout")} disabled={loggingOut} onClick={logOut}>
                <DashboardIcon name="logout" />
                <span>{loggingOut ? "Logging out…" : "Log out"}</span>
              </button>
              {logoutError && <p role="alert" className={dashboardClass("dashboard-logout-error")}>{logoutError}</p>}
            </div>
          </details>
        </div>
      )}
    </header>
  );
}
