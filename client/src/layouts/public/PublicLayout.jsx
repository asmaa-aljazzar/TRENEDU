import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Brand } from '../../components/shared/ui'
import { useMutation, useResource } from '../../hooks/useApi'
import { isVerificationRequired, leaveVerificationSession } from '../../features/student/studentVerification'
import { errorText, getSessionSignal, subscribeToSessionChanges } from '../../services/api'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import "./PublicLayout.css";

const accountLinks = {
  student: { path: '/student/dashboard', label: 'Student dashboard' },
  instructor: { path: '/instructor/analytics', label: 'My Studio' },
  admin: { path: '/admin/dashboard', label: 'Admin dashboard' },
};

const socialLinks = [
  {
    label: 'Instagram',
    url: import.meta.env.VITE_SOCIAL_INSTAGRAM_URL,
    icon: <g fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.4" cy="6.8" r="1" fill="currentColor" stroke="none" />
    </g>,
  },
  {
    label: 'LinkedIn',
    url: import.meta.env.VITE_SOCIAL_LINKEDIN_URL,
    icon: <path d="M5.5 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM4 9h3v12H4zm6 0h3v1.5c.7-1.1 1.8-1.7 3.3-1.7 2.8 0 4.2 1.7 4.2 4.7V21h-3v-7c0-1.5-.6-2.4-2-2.4S13 12.7 13 14v7h-3z" />,
  },
  {
    label: 'Facebook',
    url: import.meta.env.VITE_SOCIAL_FACEBOOK_URL,
    icon: <path d="M14 22v-9h3l.5-3H14V8.1c0-1 .3-1.6 1.7-1.6H18V3.8a20 20 0 0 0-2.6-.2c-2.6 0-4.4 1.6-4.4 4.6V10H8v3h3v9z" />,
  },
];

function LandingFooter() {
  return <footer className="landing-footer">
    <div className="landing-footer__grid">
      <div className="landing-footer__intro">
        <Brand />
        <p>A creative academy for photographers, filmmakers and visual storytellers.</p>
      </div>
      <nav className="landing-footer__links" aria-labelledby="landing-footer-explore">
        <h2 id="landing-footer-explore">Explore</h2>
        <Link to="/courses">Courses</Link>
        <Link to="/categories">Categories</Link>
        <Link to="/instructors">Instructors</Link>
      </nav>
      <section className="landing-footer__links" aria-labelledby="landing-footer-social">
        <h2 id="landing-footer-social">Social media</h2>
        <div className="landing-footer__social-icons">
          {socialLinks.map(({ label, icon, url }) => {
            const graphic = <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{icon}</svg>
            return url?.startsWith('https://')
              ? <a key={label} href={url} aria-label={label} title={label}>{graphic}</a>
              : <span key={label} role="img" aria-label={label} title={label}>{graphic}</span>
          })}
        </div>
      </section>
    </div>
    <div className="landing-footer__bottom">
      <small>© {new Date().getFullYear()} TRENEDU</small>
      <a href="#site-content">Back to top <span aria-hidden="true">↑</span></a>
    </div>
  </footer>
}

export function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isLanding = pathname === '/';
  const isVerificationPage = pathname === '/verify-email' || pathname === '/email-verified';
  const sessionSignal = useSyncExternalStore(subscribeToSessionChanges, getSessionSignal);
  const sessionKey = useMemo(() => ({ sessionSignal, isVerificationPage }), [sessionSignal, isVerificationPage]);
  const session = useResource('/user', false, sessionKey);
  const pendingVerification = isVerificationRequired(session.error);
  const leaving = useMutation();
  const guestAccount = pendingVerification
    ? { path: '/verify-email', label: 'Verify email' }
    : session.error?.response?.status === 401 ? { path: '/login', label: 'Log in' } : null;
  const account = accountLinks[session.data?.role] ?? guestAccount;
  const hasAccountActions = account || isLanding;

  useEffect(() => {
    if (!menuOpen) return
    function dismissMenu(event) {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      setMenuOpen(false)
      menuButton.current?.focus()
    }
    window.addEventListener('keydown', dismissMenu)
    return () => window.removeEventListener('keydown', dismissMenu)
  }, [menuOpen])
  // Sign out before opening a guest-only account page.
  async function switchAccount(destination) {
    const finished = await leaving.run(leaveVerificationSession);
    if (finished) {
      setMenuOpen(false);
      navigate(destination, { replace: true });
    }
  }
  const accountActions = <>
    {account && <Link className="button secondary" to={account.path} onClick={() => setMenuOpen(false)}>{account.label}</Link>}
    {pendingVerification && <>
      <button type="button" className="public-site-header__switch" disabled={leaving.pending} onClick={() => switchAccount('/login')}>Log in</button>
      <button type="button" className="public-site-header__switch" disabled={leaving.pending} onClick={() => switchAccount('/register')}>Sign up</button>
    </>}
    {isLanding && <Link className="button public-site-header__create" to="/courses" onClick={() => setMenuOpen(false)}>
      Start creating <span aria-hidden="true">↗</span>
    </Link>}
  </>;

  return <>
    <a className="button skip-content" href="#site-content">Skip to content</a>
    <header className="site-header public-site-header">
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
        {hasAccountActions && <div className="public-site-header__actions public-site-header__actions--mobile">{accountActions}</div>}
      </nav>

      {hasAccountActions && <div className="public-site-header__actions public-site-header__actions--desktop">{accountActions}</div>}
      {leaving.error && <p role="alert" className="public-site-header__error">{errorText(leaving.error)}</p>}
    </header>

    <main className="site-main" id="site-content" tabIndex={-1}><Outlet context={{ ...account, profile: session.data, sessionChecked: !session.loading && Boolean(account) }} /></main>

    {isLanding ? <LandingFooter /> : <footer className="site-footer">
      <Brand />
      <Link to="/instructors">Find an instructor</Link>
    </footer>}
  </>
}
