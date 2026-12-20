import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useResource } from '../hooks/useApi'
import { Heading, RequestState } from '../components/shared/ui'
import WorkspaceSidebar from '../components/shared/WorkspaceSidebar'
import { instructorLinks } from './instructorNavigation'

export function Studio() {
  const session = useResource('/user')
  const location = useLocation()
  if (session.error?.response?.status === 401) {
    return <Navigate replace to="/login" state={{ from: location.pathname + location.search }} />
  }
  return <div className="studio instructor-studio">
    <a className="button skip-content" href="#studio-content">Skip to content</a>
    {session.data?.role === 'instructor' && <WorkspaceSidebar label="Instructor workspace" name={session.data.name} links={instructorLinks} compact />}
    <main id="studio-content" tabIndex={-1} className="workspace"><RequestState resource={session}>
      {session.data?.role === 'instructor' ? <Outlet /> :
        <Heading label="Creator’s Studio" title="Instructor access required">Sign in with an instructor account to open this workspace.</Heading>}
    </RequestState></main>
  </div>
}
