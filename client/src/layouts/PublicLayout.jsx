import { Link, Outlet } from 'react-router-dom'
import { Brand } from '../components/shared/ui'

export function PublicLayout() {
  return <>
    <header className="site-header">
      <Brand />
      <nav aria-label="Main navigation">
        <Link to="/">Explore</Link><Link to="/courses">Courses</Link>
        <Link to="/instructors">Instructors</Link><Link to="/instructor/profile">My Studio</Link>
      </nav>
      <Link className="button secondary" to="/login">Log in</Link>
    </header>
    <main><Outlet /></main>
    <footer><Brand /><Link to="/instructors">Find an instructor</Link></footer>
  </>
}
