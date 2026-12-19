import { Link, Navigate, useLocation } from 'react-router-dom'
import { authApi } from '../../services/api'
import { useMutation, useResource } from '../../hooks/useApi'
import { Heading, MutationState, RequestState } from '../../components/shared/ui'
import { isVerificationRequired } from '../../features/student/studentVerification'

const landingPages = {
  instructor: '/instructor/profile',
  student: '/',
  admin: '/admin/dashboard',
}

function loginDestination(role, requestedPath) {
  if (typeof requestedPath === 'string' && /^\/courses\/[a-z0-9-]+$/i.test(requestedPath)) {
    return requestedPath
  }
  if (['student', 'instructor'].includes(role) && typeof requestedPath === 'string' &&
    /^\/(?:courses\/[a-z0-9-]+\/checkout|checkout\/(?:success|cancel)|student\/payment-history)(?:\?.*)?$/i.test(requestedPath)) {
    return requestedPath
  }

  const requestedRole = typeof requestedPath === 'string' &&
    requestedPath.match(/^\/(instructor|student|admin)(?=\/|\?|#|$)/)?.[1]

  return requestedRole === role ? requestedPath : landingPages[role] ?? '/'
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
    {signedOut ? <form className="panel" onSubmit={signIn}>
      <label>Email<input name="email" type="email" autoComplete="username" required /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
      <button disabled={mutation.pending}>Log in</button>
      <MutationState mutation={mutation} />
    </form> : <RequestState resource={session} />}
    <div className="actions">
      {signedOut && <>
        <Link className="button secondary" to="/register" state={{ from }}>Create a student account</Link>
        <Link className="button secondary" to="/forgot-password">Forgot password?</Link>
      </>}
      <Link className="button secondary" to="/">← Back to home</Link>
    </div>
  </div>
}
