import { Link, useLocation, useNavigate } from 'react-router-dom'
import { authApi } from '../../services/api'
import { useMutation } from '../../hooks/useApi'
import { Heading, MutationState } from '../../components/shared/ui'

export function Login() {
  const mutation = useMutation()
  const navigate = useNavigate()
  const location = useLocation()
  async function signIn(event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const loggedIn = await mutation.run(async () => {
      await authApi.get('/sanctum/csrf-cookie')
      await authApi.post('/login', Object.fromEntries(values))
      return true
    })
    if (loggedIn) navigate(location.state?.from || '/instructor/profile', { replace: true })
  }
  return <div className="container narrow">
    <Heading label="TRENEDU" title="Log in" />
    <form className="panel" onSubmit={signIn}>
      <label>Email<input name="email" type="email" autoComplete="username" required /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
      <button disabled={mutation.pending}>Log in</button>
      <MutationState mutation={mutation} />
    </form>
    <Link to="/">← Back to home</Link>
  </div>
}
