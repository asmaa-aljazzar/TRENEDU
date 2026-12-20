import { Link, Navigate, useLocation } from 'react-router-dom'
import { authApi } from '../../services/api'
import { useMutation, useResource } from '../../hooks/useApi'
import { Heading, MutationState, RequestState } from '../../components/shared/ui'
import LoadingState from '../../components/shared/loading/LoadingState'
import Skeleton from '../../components/shared/loading/Skeleton'
import PasswordField from '../../components/shared/PasswordField'
import { isVerificationRequired } from '../../features/student/studentVerification'

const landingPages = {
  instructor: '/instructor/analytics',
  student: '/student/dashboard',
  admin: '/admin/dashboard',
}

// Keep return navigation inside the signed-in role's workspace or a permitted course flow.
function loginDestination(role, requestedPath) {
  if (typeof requestedPath === 'string' &&
    /^\/(?:courses\/[a-z0-9-]+|student\/browse\/[a-z0-9-]+|instructors\/[1-9]\d*(?:#write-instructor-review)?)$/i.test(requestedPath)) {
    return requestedPath
  }
  if (['student', 'instructor'].includes(role) && typeof requestedPath === 'string' &&
    /^\/(?:courses\/[a-z0-9-]+\/checkout|student\/browse\/[a-z0-9-]+\/checkout|checkout\/(?:success|cancel)|student\/payment-history)(?:\?.*)?$/i.test(requestedPath)) {
    return requestedPath
  }

  const requestedRole = typeof requestedPath === 'string' &&
    requestedPath.match(/^\/(instructor|student|admin)(?=\/|\?|#|$)/)?.[1]

  return requestedRole === role || (role === 'instructor' && requestedRole === 'student')
    ? requestedPath : landingPages[role] ?? '/'
}

export function Login() {
  const mutation = useMutation()
  const session = useResource('/user')
  const location = useLocation()
  const from = location.state?.from
  const signedOut = session.error?.response?.status === 401

  if (session.data) {
    return <Navigate to={loginDestination(session.data.role, from)} replace />
  }
  if (isVerificationRequired(session.error)) {
    return <Navigate to="/verify-email" state={{ from }} replace />
  }

  // Authenticate with Laravel, then reload the session before role navigation.
  async function signIn(event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const loggedIn = await mutation.run(async () => {
      await authApi.get('/sanctum/csrf-cookie')
      await authApi.post('/login', Object.fromEntries(values))
      return true
    })
    if (loggedIn) session.reload()
  }
  return <div className="container narrow">
    <Heading label="TRENEDU" title="Log in" />
    {session.loading ? <section className="panel" aria-busy="true"><LoadingState label="Checking your session…" variant="form" /></section>
      : signedOut ? <form className="panel" onSubmit={signIn}>
      <label>Email<input name="email" type="email" autoComplete="username" required /></label>
      <PasswordField label="Password" name="password" autoComplete="current-password" />
      <button disabled={mutation.pending}>Log in</button>
      <MutationState mutation={mutation} />
    </form> : <RequestState resource={session} />}
    <div className="actions">
      {session.loading && <><Skeleton width="12rem" height="2.75rem" /><Skeleton width="10rem" height="2.75rem" /></>}
      {signedOut && <>
        <Link className="button secondary" to="/register" state={{ from }}>Create a student account</Link>
        <Link className="button secondary" to="/forgot-password">Forgot password?</Link>
      </>}
      <Link className="button secondary" to="/">← Back to home</Link>
    </div>
  </div>
}
