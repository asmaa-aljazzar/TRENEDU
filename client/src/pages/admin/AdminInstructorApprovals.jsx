import { useState } from 'react'
import { Heading, MutationState, Pagination, RequestState } from '../../components/shared/ui'
import { useConfirmation } from '../../components/shared/confirmation/confirmationContext'
import { useAsyncAction, useResource } from '../../hooks/useApi'
import api from '../../services/api'
import { adminStyles } from './adminStyles'

// Show instructor applications and submit approval decisions to Laravel.
export default function AdminInstructorApprovals() {
  const [status, setStatus] = useState('pending')
  const [page, setPage] = useState(1)
  const [reasons, setReasons] = useState({})
  const query = new URLSearchParams({ per_page: '9', page: String(page), ...(status ? { approval_status: status } : {}) })
  const profiles = useResource(`/admin/instructor-profiles?${query}`)
  const mutation = useAsyncAction()
  const confirm = useConfirmation()

  // Confirm the decision and refresh the queue after Laravel accepts it.
  async function decide(profile, approval_status) {
    const rejection_reason = reasons[profile.id]?.trim()
    if (approval_status === 'rejected' && !rejection_reason) return
    const action = approval_status === 'approved' ? 'Approve' : 'Reject'
    if (!await confirm({ title: `${action} ${profile.instructor?.name ?? 'instructor'}?`, message: `${action} this instructor application.`, confirmLabel: action })) return
    const result = await mutation.run(() => api.patch(`/admin/instructor-profiles/${profile.id}/approval`, {
      approval_status, ...(approval_status === 'rejected' ? { rejection_reason } : {}),
    }), `Application ${approval_status}.`)
    if (result) {
      if (status && status !== approval_status && profiles.data.length === 1 && page > 1) setPage(page - 1)
      else profiles.reload()
    }
  }

  return <section className={`${adminStyles.page} mx-auto`}>
    <Heading label="Admin workspace" title="Instructor approvals">Review profiles before they can teach.</Heading>
    <div className={`panel ${adminStyles.filters}`}><label>Status<select value={status} onChange={event => { setStatus(event.target.value); setPage(1) }}><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="">All</option></select></label></div>
    <MutationState mutation={mutation} />
    <RequestState resource={profiles} loadingVariant="cards" loadingLabel="Loading instructor profiles…">
      {profiles.data && <>
        {profiles.data.length ? <div className={adminStyles.cards}>{profiles.data.map(profile => <article className="panel" key={profile.id}>
          <div className="spread"><h2>{profile.instructor?.name ?? 'Instructor'}</h2><span className={adminStyles.badge}>{profile.approval_status}</span></div>
          <p>{profile.instructor?.email}</p><p>{profile.headline || 'No headline provided.'}</p>
          {profile.bio && <p>{profile.bio}</p>}
          {profile.portfolio_url && <p><a href={profile.portfolio_url} target="_blank" rel="noopener noreferrer">View portfolio</a></p>}
          {profile.rejection_reason && <p>Reason: {profile.rejection_reason}</p>}
          <label>Reason for rejection<textarea value={reasons[profile.id] ?? ''} maxLength={2000} onChange={event => setReasons(current => ({ ...current, [profile.id]: event.target.value }))} /></label>
          <div className="actions"><button type="button" disabled={mutation.pending || profile.approval_status === 'approved'} onClick={() => decide(profile, 'approved')}>Approve</button><button type="button" className="secondary" disabled={mutation.pending || !reasons[profile.id]?.trim()} onClick={() => decide(profile, 'rejected')}>Reject</button></div>
        </article>)}</div> : <p className="panel">No instructor profiles match this status.</p>}
        <Pagination page={page} pageCount={profiles.meta?.last_page ?? 1} setPage={setPage} />
      </>}
    </RequestState>
  </section>
}
