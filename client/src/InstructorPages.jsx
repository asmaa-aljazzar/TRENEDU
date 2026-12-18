import { useState } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { api, authApi, useMutation, useResource } from './api'
import { Brand, Heading, MutationState, RequestState } from './ui'

export function Studio() {
  const session = useResource('/user')
  const logout = useMutation()
  const location = useLocation()
  const navigate = useNavigate()
  if (session.error?.response?.status === 401) {
    return <Navigate replace to="/login" state={{ from: location.pathname + location.search }} />
  }
  async function signOut() {
    const done = await logout.run(async () => { await authApi.post('/logout'); return true })
    if (done) navigate('/', { replace: true })
  }
  return <div className="studio">
    <aside>
      <Brand />
      <p className="eyebrow">Instructor workspace</p>
      <nav aria-label="Instructor workspace">
        <NavLink to="/instructor/profile">Instructor profile</NavLink>
        <NavLink to="/instructor/quizzes">Quiz studio</NavLink>
        <NavLink to="/instructor/submissions">Project feedback</NavLink>
      </nav>
      <div className="studio-account">
        <strong>{session.data?.name}</strong>
        {session.data && <button className="text-button" type="button" onClick={signOut} disabled={logout.pending}>Log out</button>}
        <MutationState mutation={logout} />
      </div>
    </aside>
    <main className="workspace"><RequestState resource={session}>
      {session.data?.role === 'instructor' ? <Outlet /> :
        <Heading label="Creator’s Studio" title="Instructor access required">Sign in with an instructor account to open this workspace.</Heading>}
    </RequestState></main>
  </div>
}

const path = '/instructor/profile'
export function InstructorProfile() {
  const profile = useResource(path)
  return <>
    <Heading label="Creator’s Studio / Instructor" title="Instructor profile">Update your professional details and check approval status.</Heading>
    <RequestState resource={profile}>{profile.data && <ProfileForm initial={profile.data} />}</RequestState>
  </>
}

function ProfileForm({ initial }) {
  const [profile, setProfile] = useState(initial)
  const mutation = useMutation()
  async function save(event) {
    event.preventDefault()
    const payload = Object.fromEntries([...new FormData(event.currentTarget)].map(([key, value]) => [key, value.trim() || null]))
    const updated = await mutation.run(async () => (await api.patch(path, payload)).data.data)
    if (updated) setProfile(updated)
  }
  async function submit() {
    const updated = await mutation.run(async () => (await api.post(path + '/submit')).data.data)
    if (updated) setProfile(updated)
  }
  return <>
    <section className="panel spread">
      <div><h2>Approval status</h2><p className="badge">{profile.approval_status}</p>
        {profile.rejection_reason && <p>{profile.rejection_reason}</p>}</div>
      {profile.approval_status === 'rejected' && <button type="button" onClick={submit} disabled={mutation.pending}>Resubmit for review</button>}
    </section>
    <form className="panel" onSubmit={save}>
      <h2>Professional details</h2>
      <label>Headline<input name="headline" defaultValue={profile.headline || ''} maxLength={255} /></label>
      <label>Bio<textarea rows="7" name="bio" defaultValue={profile.bio || ''} maxLength={10000} /></label>
      <label>Portfolio URL<input type="url" name="portfolio_url" defaultValue={profile.portfolio_url || ''} maxLength={2048} /></label>
      <button disabled={mutation.pending}>Save profile</button>
      <MutationState mutation={mutation} success="Profile updated." />
    </form>
  </>
}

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
