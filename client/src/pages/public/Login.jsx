import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { authApi } from '../../services/api'
import { useMutation, useResource } from '../../hooks/useApi'
import { Heading, MutationState, RequestState } from '../../components/shared/ui'

export function Login() {
  const mutation = useMutation()
  const session = useResource('/user')
  const navigate = useNavigate()
  const location = useLocation()
  const destination = location.state?.from || '/instructor/profile'
  const signedOut = session.error?.response?.status === 401

  if (session.data) return <Navigate to={destination} replace />

  async function signIn(event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const loggedIn = await mutation.run(async () => {
      await authApi.get('/sanctum/csrf-cookie')
      await authApi.post('/login', Object.fromEntries(values))
      return true
    })
    if (loggedIn) navigate(destination, { replace: true })
  }
  return <div className="container narrow">
    <Heading label="TRENEDU" title="Log in" />
    {signedOut ? <form className="panel" onSubmit={signIn}>
      <label>Email<input name="email" type="email" autoComplete="username" required /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
      <button disabled={mutation.pending}>Log in</button>
      <MutationState mutation={mutation} />
    </form> : <RequestState resource={session} />}
    <Link to="/">← Back to home</Link>
  </div>
}
