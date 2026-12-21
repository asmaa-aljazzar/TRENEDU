import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAsyncAction } from '../../hooks/useApi'
import { authApi } from '../../services/api'
import DashboardIcon from '../student/StudentDashboard/DashboardIcon'
import { Brand, MutationState } from './ui'

// Keep the selected workspace link active across its detail pages and assigned subsection.
function isCurrentWorkspaceLink(pathname, { to, activeWithin }) {
  return pathname === to || pathname.startsWith(`${to}/`) || Boolean(activeWithin && pathname.startsWith(activeWithin))
}

// Render navigation and account controls shared by admin and instructor workspaces.
export default function WorkspaceSidebar({ label, name, links, compact = false }) {
  const logout = useAsyncAction()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  // End the current Laravel session and return to shared sign-in.
  async function signOut() {
    const done = await logout.run(async () => {
      await authApi.get('/sanctum/csrf-cookie')
      await authApi.post('/logout')
      return true
    })
    if (done) navigate('/login', { replace: true })
  }

  return <aside className={compact ? 'studio-sidebar-compact' : undefined}>
    <Brand />
    <p className="eyebrow">{label}</p>
    <nav aria-label={label}>
      {links.map(link => <Link key={link.to} to={link.to}
        className={isCurrentWorkspaceLink(pathname, link) ? 'active' : undefined}
        aria-current={isCurrentWorkspaceLink(pathname, link) ? 'page' : undefined}>
        {link.icon && <DashboardIcon name={link.icon} />}
        <span>{link.text}</span>
      </Link>)}
    </nav>
    <div className="studio-account">
      <strong>{name}</strong>
      <button type="button" className="secondary" disabled={logout.pending} onClick={signOut}>
        {compact && <DashboardIcon name="logout" size={16} />}
        {logout.pending ? "Logging out…" : "Log out"}
      </button>
      <MutationState mutation={logout} showPending={false} />
    </div>
  </aside>
}
