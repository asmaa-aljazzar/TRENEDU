import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Brand } from '../../components/shared/ui'
import { useMutation, useResource } from '../../hooks/useApi'
import { isVerificationRequired, leaveVerificationSession } from '../../features/student/studentVerification'
import { errorText } from '../../services/api'
import { useRef, useState } from "react";
import "./PublicLayout.css";

const accountLinks = {
  student: { path: '/student/dashboard', label: 'Student dashboard' },
  instructor: { path: '/instructor/analytics', label: 'My Studio' },
  admin: { path: '/admin/dashboard', label: 'Admin dashboard' },
};

export function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const session = useResource('/user', false, pathname);
  const pendingVerification = isVerificationRequired(session.error);
  const leaving = useMutation();
  const guestAccount = pendingVerification
    ? { path: '/verify-email', label: 'Verify email' }
    : session.error?.response?.status === 401 ? { path: '/login', label: 'Log in' } : null;
  const account = accountLinks[session.data?.role] ?? guestAccount;

  function dismissMenu(event) {
    if (menuOpen && event.key === "Escape") {
      setMenuOpen(false);
      menuButton.current?.focus();
    }
  }
  // Sign out before opening a guest-only account page.
  async function switchAccount(destination) {
    const finished = await leaving.run(leaveVerificationSession);
    if (finished) {
      setMenuOpen(false);
      navigate(destination, { replace: true });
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
        {!session.data && <NavLink to="/instructor/analytics" onClick={() => setMenuOpen(false)}>My Studio</NavLink>}
        {account && <Link
          className="public-site-header__mobile-login"
          to={account.path}
          onClick={() => setMenuOpen(false)}
        >
          {account.label}
        </Link>}
        {pendingVerification && <>
          <button type="button" className="public-site-header__mobile-switch" disabled={leaving.pending} onClick={() => switchAccount('/login')}>Log in</button>
          <button type="button" className="public-site-header__mobile-switch" disabled={leaving.pending} onClick={() => switchAccount('/register')}>Sign up</button>
        </>}
      </nav>

      {account && <div className="public-site-header__account-actions">
        <Link className="button secondary" to={account.path}>{account.label}</Link>
        {pendingVerification && <>
          <button type="button" className="public-site-header__switch" disabled={leaving.pending} onClick={() => switchAccount('/login')}>Log in</button>
          <button type="button" className="public-site-header__switch" disabled={leaving.pending} onClick={() => switchAccount('/register')}>Sign up</button>
        </>}
      </div>}
      {leaving.error && <p role="alert" className="public-site-header__error">{errorText(leaving.error)}</p>}
    </header>

    <main className="site-main" id="site-content" tabIndex={-1}><Outlet context={account} /></main>

    <footer className="site-footer">
      <Brand />
      <Link to="/instructors">Find an instructor</Link>
    </footer>  </>
}
