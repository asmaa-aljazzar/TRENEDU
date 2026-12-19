import { Link, NavLink, Outlet } from 'react-router-dom'
import { Brand } from '../../components/shared/ui'
import { useRef, useState } from "react";
import "./PublicLayout.css";

export function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef(null);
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
        <span aria-hidden="true">{menuOpen ? "×" : "☰"}</span>
      </button>

      <nav
        id="public-navigation"
        aria-label="Main navigation"
        data-open={menuOpen}
      >
        <NavLink to="/" end onClick={() => setMenuOpen(false)}>Explore</NavLink>
        <NavLink to="/courses" onClick={() => setMenuOpen(false)}>Courses</NavLink>
        <NavLink to="/instructors" onClick={() => setMenuOpen(false)}>Instructors</NavLink>
        <NavLink to="/instructor/profile" onClick={() => setMenuOpen(false)}>My Studio</NavLink>
        <Link
          className="public-site-header__mobile-login"
          to="/login"
          onClick={() => setMenuOpen(false)}
        >
          Log in
        </Link>
      </nav>

      <Link className="button secondary" to="/login">Log in</Link>
    </header>

    <main className="site-main" id="site-content" tabIndex={-1}><Outlet /></main>

    <footer className="site-footer">
      <Brand />
      <Link to="/instructors">Find an instructor</Link>
    </footer>  </>
}
