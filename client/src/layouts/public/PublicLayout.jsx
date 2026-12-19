import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Brand } from '../../components/shared/ui'
import { useResource } from '../../hooks/useApi'
import { isVerificationRequired } from '../../features/student/studentVerification'
import { useRef, useState } from "react";
import "./PublicLayout.css";

const accountLinks = {
  student: { path: '/student/dashboard', label: 'Student dashboard' },
  instructor: { path: '/instructor/profile', label: 'My Studio' },
  admin: { path: '/admin/dashboard', label: 'Admin dashboard' },
};

export function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef(null);
  const { pathname } = useLocation();
  const session = useResource('/user', false, pathname);
  const guestAccount = isVerificationRequired(session.error)
    ? { path: '/verify-email', label: 'Verify email' }
    : session.error?.response?.status === 401 ? { path: '/login', label: 'Log in' } : null;
  const account = accountLinks[session.data?.role] ?? guestAccount;

  function dismissMenu(event) {
    if (menuOpen && event.key === "Escape") {
      setMenuOpen(false);
      menuButton.current?.focus();
    }
  }
  return <>
    <a className="button skip-content" href="#site-content">Skip to content</a>
    <header className="site-header public-site-header" onKeyDown={dismissMenu}>
      <Brand />

      <button
        ref={menuButton}
        type="button"
        className="public-site-header__menu"
        aria-expanded={menuOpen}
        aria-controls="public-navigation"
        aria-label={menuOpen ? "Close navigation" : "Open navigation"}
        onClick={() => setMenuOpen((open) => !open)}
      >
        <span className="public-site-header__menu-icon" aria-hidden="true" />
      </button>

      <nav
        id="public-navigation"
        aria-label="Main navigation"
        data-open={menuOpen}
      >
        <NavLink to="/" end onClick={() => setMenuOpen(false)}>Explore</NavLink>
        <NavLink to="/courses" onClick={() => setMenuOpen(false)}>Courses</NavLink>
        <NavLink to="/instructors" onClick={() => setMenuOpen(false)}>Instructors</NavLink>
        {!session.data && <NavLink to="/instructor/profile" onClick={() => setMenuOpen(false)}>My Studio</NavLink>}
        {account && <Link
          className="public-site-header__mobile-login"
          to={account.path}
          onClick={() => setMenuOpen(false)}
        >
          {account.label}
        </Link>}
      </nav>

      {account && <Link className="button secondary" to={account.path}>{account.label}</Link>}
    </header>

    <main className="site-main" id="site-content" tabIndex={-1}><Outlet context={account} /></main>

    <footer className="site-footer">
      <Brand />
      <Link to="/instructors">Find an instructor</Link>
    </footer>  </>
}
