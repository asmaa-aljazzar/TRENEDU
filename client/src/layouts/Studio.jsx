import { Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { authApi } from '../services/api'
import { useMutation, useResource } from '../hooks/useApi'
import { Brand, Heading, MutationState, RequestState } from '../components/shared/ui'

export function Studio() {
  const session = useResource('/user')
  const logout = useMutation()
  const location = useLocation()
  const navigate = useNavigate()
  if (session.error?.response?.status === 401) {
    return <Navigate replace to="/login" state={{ from: location.pathname + location.search }} />
  }
  async function signOut() {
    const done = await logout.run(async () => {
      await authApi.get('/sanctum/csrf-cookie')
      await authApi.post('/logout')
      return true
    })
    if (done) navigate('/login', { replace: true })
  }
  return <div className="studio">
    <a className="button skip-content" href="#studio-content">Skip to content</a>
    <aside>
      <Brand />
      <p className="eyebrow">Instructor workspace</p>
      {session.data?.role === 'instructor' && <nav aria-label="Instructor workspace">
        <NavLink to="/instructor/analytics">Teaching overview</NavLink>
        <NavLink to={location.pathname === '/instructor' ? '/instructor' : '/instructor/enrolled-students'} end>Enrolled students</NavLink>
        <NavLink to="/instructor/course-performance">Course performance</NavLink>
        <NavLink to="/instructor/profile">Instructor profile</NavLink>
        <NavLink to="/instructor/courses">My courses</NavLink>
        <NavLink to="/instructor/quizzes">Quiz studio</NavLink>
        <NavLink to="/instructor/submissions">Project feedback</NavLink>
      </nav>}
      <div className="studio-account">
        <strong>{session.data?.name}</strong>
        {session.data && <button className="text-button" type="button" onClick={signOut} disabled={logout.pending}>Log out</button>}
        <MutationState mutation={logout} />
      </div>
    </aside>
    <main id="studio-content" tabIndex={-1} className="workspace"><RequestState resource={session}>
      {session.data?.role === 'instructor' ? <Outlet /> :
        <Heading label="Creator’s Studio" title="Instructor access required">Sign in with an instructor account to open this workspace.</Heading>}
    </RequestState></main>
  </div>
}
