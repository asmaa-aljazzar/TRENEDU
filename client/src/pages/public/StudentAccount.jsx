import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Heading, MutationState, RequestState } from '../../components/shared/ui'
import { useMutation, useResource } from '../../hooks/useApi'
import { authApi } from '../../services/api'
import { isVerificationRequired } from '../../features/student/studentVerification'

const titles = {
  register: 'Create a student account',
  'forgot-password': 'Forgot password',
  'reset-password': 'Reset password',
}
const returnKey = 'trenedu.verification.return'
const studentDestination = /^\/(?:courses\/[a-z0-9-]+|student(?:\/(?:[a-z0-9-]|%[0-9a-f]{2})+)*)$/i

export function StudentAccount({ action }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [search] = useSearchParams()
  const mutation = useMutation()
  const [message, setMessage] = useState('')
  const register = action === 'register'
  const reset = action === 'reset-password'
  const token = search.get('token')
  const title = titles[action]

  async function submit(event) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    const result = await mutation.run(async () => {
      await authApi.get('/sanctum/csrf-cookie')
      const { data } = await authApi.post('/' + action, reset ? { ...values, token } : values)
      return data
    })
    if (!result) return
    if (register) navigate('/verify-email', { state: location.state, replace: true })
    else setMessage(result.message)
  }

  return <div className="container narrow">
    <Heading label="TRENEDU" title={title} />
    {message ? <p role="status">{message}</p> :
      reset && !token ? <>
        <p role="alert">Open the link in your reset email.</p>
        <Link className="button secondary" to="/forgot-password">Request a new link</Link>
      </> :
      <form className="panel" onSubmit={submit}>
        {register && <label>Full name<input name="name" autoComplete="name" maxLength={255} required /></label>}
        <label>Email<input name="email" type="email" autoComplete="email" defaultValue={reset ? search.get('email') ?? '' : ''} required /></label>
        {(register || reset) && <>
          <label>New password<input name="password" type="password" autoComplete="new-password" minLength={8} required /></label>
          <label>Confirm password<input name="password_confirmation" type="password" autoComplete="new-password" minLength={8} required /></label>
        </>}
        <button disabled={mutation.pending}>{action === 'forgot-password' ? 'Send reset link' : title}</button>
        <MutationState mutation={mutation} />
      </form>}
    <Link className="button secondary" to="/login" state={location.state}>Back to log in</Link>
  </div>
}

export function VerifyStudentEmail() {
  const session = useResource('/user')
  const { state } = useLocation()
  const navigate = useNavigate()
  const mutation = useMutation()
  const [message, setMessage] = useState('')
  const from = state?.from
  const pending = isVerificationRequired(session.error)
  useEffect(() => {
    if (pending && studentDestination.test(from ?? '')) localStorage.setItem(returnKey, from)
  }, [pending, from])

  async function sessionAction(path) {
    const result = await mutation.run(async () => {
      await authApi.get('/sanctum/csrf-cookie')
      const { data } = await authApi.post(path)
      return data ?? ''
    })
    if (result === undefined) return
    if (path === '/logout') {
      localStorage.removeItem(returnKey)
      navigate('/login', { replace: true })
    } else setMessage(result.message)
  }

  if (session.data) {
    const requested = from ?? localStorage.getItem(returnKey)
    const target = session.data.role === 'student' && studentDestination.test(requested ?? '') ? requested : '/student/dashboard'
    return <div className="container narrow">
      <Heading label="TRENEDU" title={session.data.role === 'student' ? 'Email verified' : 'Verification is not required'} />
      <Link className="button" to={session.data.role === 'student' ? target : '/'} onClick={() => localStorage.removeItem(returnKey)}>
        {session.data.role !== 'student' ? 'Back to home' : target.startsWith('/courses/') ? 'Return to course' : 'Continue to student workspace'}
      </Link>
    </div>
  }

  return <div className="container narrow">
    <Heading label="TRENEDU" title="Verify your email" />
    {pending ? <section className="panel">
      <p>Open the verification link sent to your email to start learning.</p>
      <div className="actions">
        <button type="button" onClick={() => session.reload()} disabled={mutation.pending}>Check verification</button>
        <button type="button" className="secondary" onClick={() => sessionAction('/email/verification-notification')} disabled={mutation.pending}>Resend verification email</button>
        <button type="button" className="secondary" onClick={() => sessionAction('/logout')} disabled={mutation.pending}>Sign out</button>
      </div>
      {message && <p role="status">{message}</p>}
      <MutationState mutation={mutation} />
    </section> : session.error?.response?.status === 401
      ? <Link className="button secondary" to="/login" state={{ from }}>Log in to continue</Link>
      : <RequestState resource={session} />}
  </div>
}
