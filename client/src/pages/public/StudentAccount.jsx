import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Heading, MutationState, RequestState } from '../../components/shared/ui'
import { useAsyncAction, useResource } from '../../hooks/useApi'
import { authApi } from '../../services/api'
import { isVerificationRequired, leaveVerificationSession } from '../../features/student/studentVerification'
import PasswordField from '../../components/shared/PasswordField'
import { authStyles } from '../../layouts/public/authStyles'

const titles = {
  'forgot-password': 'Forgot password',
  'reset-password': 'Reset password',
}
const returnKey = 'trenedu.verification.return'
const studentDestination = /^\/(?:courses\/[a-z0-9-]+|student(?:\/(?:[a-z0-9-]|%[0-9a-f]{2})+)*|instructors\/[1-9]\d*(?:#write-instructor-review)?)$/i

export function StudentAccount({ action }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [search] = useSearchParams()
  const mutation = useAsyncAction()
  const [message, setMessage] = useState('')
  const register = action === 'register'
  const reset = action === 'reset-password'
  const token = search.get('token')
  const title = titles[action]

  // Submit the account form to Laravel with a fresh CSRF cookie.
  async function submit(event) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    const result = await mutation.run(async () => {
      await authApi.get('/sanctum/csrf-cookie')
      const { data } = await authApi.post('/' + action, reset ? { ...values, token } : values)
      return data
    })
    if (!result) return
    if (register) navigate('/verify-email', {
      state: { ...location.state, mailDeliveryFailed: result.verification_email_sent === false },
      replace: true,
    })
    else setMessage(result.message)
  }

  if (register) return <section className={authStyles.panel}>
    <Heading label="New account" title="Create your account." />
    <form className={authStyles.form} onSubmit={submit}>
      <label>Full name<input name="name" autoComplete="name" placeholder="Your name" maxLength={255} required /></label>
      <label>Email<input name="email" type="email" autoComplete="email" placeholder="name@example.com" required /></label>
      <div className={authStyles.passwords}>
        <PasswordField label="Password" name="password" autoComplete="new-password" minLength={8}
          placeholder="At least 8 characters" />
        <PasswordField label="Confirm password" name="password_confirmation" autoComplete="new-password" minLength={8} />
      </div>
      <button className={authStyles.submit} type="submit" disabled={mutation.pending}>Create account</button>
      <MutationState mutation={mutation} />
    </form>
    <p className={authStyles.links}>Already have an account? <Link to="/login" state={location.state}>Log in</Link></p>
  </section>

  return <div className="container mx-auto w-[min(1180px,92%)]! py-[clamp(1.5rem,4vw,3.5rem)] narrow">
    <Heading label="TRENEDU" title={title} />
    {message ? <p role="status">{message}</p> :
      reset && !token ? <>
        <p role="alert">Open the link in your reset email.</p>
      </> :
      <form className="panel" onSubmit={submit}>
        <label>Email<input name="email" type="email" autoComplete="email" defaultValue={reset ? search.get('email') ?? '' : ''} required /></label>
        {reset && <>
          <PasswordField label="New password" name="password" autoComplete="new-password" minLength={8} />
          <PasswordField label="Confirm password" name="password_confirmation" autoComplete="new-password" minLength={8} />
        </>}
        <button disabled={mutation.pending}>{action === 'forgot-password' ? 'Send reset link' : title}</button>
        <MutationState mutation={mutation} />
      </form>}
    <div className="mt-4 flex flex-wrap gap-3">
      {reset && !token && !message && <Link className="button secondary" to="/forgot-password">Request a new link</Link>}
      <Link className="button secondary" to="/login" state={location.state}>Back to log in</Link>
    </div>
  </div>
}

export function VerifyStudentEmail() {
  const session = useResource('/user')
  const { state } = useLocation()
  const navigate = useNavigate()
  const mutation = useAsyncAction()
  const [message, setMessage] = useState('')
  const from = state?.from
  const pending = isVerificationRequired(session.error)
  useEffect(() => {
    if (pending && studentDestination.test(from ?? '')) localStorage.setItem(returnKey, from)
  }, [pending, from])

  // Resend verification or end the pending session.
  async function sessionAction(path, destination = '/login') {
    const result = await mutation.run(async () => {
      if (path === '/logout') return leaveVerificationSession()
      await authApi.get('/sanctum/csrf-cookie')
      const { data } = await authApi.post(path)
      return data ?? ''
    })
    if (result === undefined) return
    if (path === '/logout') {
      navigate(destination, { replace: true })
    } else setMessage(result.message)
  }

  if (session.data) {
    const requested = from ?? localStorage.getItem(returnKey)
    const target = session.data.role === 'student' && studentDestination.test(requested ?? '') ? requested : '/student/dashboard'
    const label = target.startsWith('/courses/') ? 'Return to course'
      : target.startsWith('/instructors/') ? 'Return to instructor profile' : 'Continue to student workspace'
    return <div className="container mx-auto w-[min(1180px,92%)]! py-[clamp(1.5rem,4vw,3.5rem)] narrow">
      <Heading label="TRENEDU" title={session.data.role === 'student' ? 'Email verified' : 'Verification is not required'} />
      <Link className="button" to={session.data.role === 'student' ? target : '/'} onClick={() => localStorage.removeItem(returnKey)}>
        {session.data.role !== 'student' ? 'Back to home' : label}
      </Link>
    </div>
  }

  return <div className="container mx-auto w-[min(1180px,92%)]! py-[clamp(1.5rem,4vw,3.5rem)] narrow">
    <Heading label="TRENEDU" title="Verify your email" />
    {pending ? <section className="panel">
      <p>Check your email for a verification link to start learning.</p>
      {state?.mailDeliveryFailed && <p role="alert">Your account was created, but the verification email could not be sent. Please try resending it later.</p>}
      <div className="actions">
        <button type="button" onClick={() => session.reload()} disabled={mutation.pending}>Check verification</button>
        <button type="button" className="secondary" onClick={() => sessionAction('/email/verification-notification')} disabled={mutation.pending}>Resend verification email</button>
      </div>
      <p>Want to use another account?</p>
      <div className="actions">
        <button type="button" className="secondary" onClick={() => sessionAction('/logout', '/login')} disabled={mutation.pending}>Log in</button>
        <button type="button" className="secondary" onClick={() => sessionAction('/logout', '/register')} disabled={mutation.pending}>Sign up</button>
      </div>
      {message && <p role="status">{message}</p>}
      <MutationState mutation={mutation} />
    </section> : session.error?.response?.status === 401
      ? <Link className="button secondary" to="/login" state={{ from }}>Log in to continue</Link>
      : <RequestState resource={session} />}
  </div>
}
