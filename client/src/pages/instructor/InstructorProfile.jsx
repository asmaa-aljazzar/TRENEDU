import { useState } from 'react'
import { api } from '../../services/api'
import { useAsyncAction, useResource } from '../../hooks/useApi'
import { Heading, MutationState, RequestState } from '../../components/shared/ui'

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
  const mutation = useAsyncAction()
  async function save(event) {
    event.preventDefault()
    const payload = Object.fromEntries([...new FormData(event.currentTarget)].map(([key, value]) => [key, value.trim() || null]))
    const updated = await mutation.run(async () => (await api.patch(path, payload)).data.data, 'Profile updated.')
    if (updated) setProfile(updated)
  }
  async function submit() {
    const updated = await mutation.run(async () => (await api.post(path + '/submit')).data.data, 'Profile submitted for review.')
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
      <MutationState mutation={mutation} />
    </form>
  </>
}
