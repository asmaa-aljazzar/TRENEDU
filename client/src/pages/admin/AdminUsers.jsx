import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Heading, MutationState, Pagination, RequestState } from '../../components/shared/ui'
import { useAsyncAction, useResource } from '../../hooks/useApi'
import { useConfirmation } from '../../components/shared/confirmation/confirmationContext'
import api from '../../services/api'
import { adminStyles } from './adminStyles'

// Let administrators search accounts and manage access with explicit confirmation.
export default function AdminUsers() {
  const { user: currentUser } = useOutletContext()
  const [filters, setFilters] = useState({ search: '', role: '', status: '' })
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const query = new URLSearchParams({ per_page: '15', page: String(page), ...Object.fromEntries(Object.entries(filters).filter(([, value]) => value)) })
  const users = useResource(`/admin/users?${query}`)
  const mutation = useAsyncAction()
  const confirm = useConfirmation()

  // Apply search after submission so typing does not issue a request per key.
  function submitSearch(event) {
    event.preventDefault()
    setFilters(current => ({ ...current, search: search.trim() }))
    setPage(1)
  }

  // Ask before changing an account's sign-in status.
  async function changeStatus(user) {
    const next = user.status === 'active' ? 'suspended' : 'active'
    if (!await confirm({ title: `${next === 'active' ? 'Reactivate' : 'Suspend'} ${user.name}?`, message: next === 'active' ? 'This account will regain access.' : 'This account will lose access to protected pages.', confirmLabel: next === 'active' ? 'Reactivate' : 'Suspend' })) return
    const result = await mutation.run(() => api.patch(`/admin/users/${user.id}/status`, { status: next }), `Account ${next}.`)
    if (result) users.reload()
  }

  return <section className={adminStyles.page}>
    <Heading label="Admin workspace" title="Users">Find accounts and manage access.</Heading>
    <form className={`panel ${adminStyles.filters} [&>label]:mb-0`} onSubmit={submitSearch}>
      <label>Search name or email<input value={search} onChange={event => setSearch(event.target.value)} maxLength={100} /></label>
      <label>Role<select value={filters.role} onChange={event => { setFilters(current => ({ ...current, role: event.target.value })); setPage(1) }}><option value="">All roles</option><option value="student">Student</option><option value="instructor">Instructor</option><option value="admin">Admin</option></select></label>
      <label>Status<select value={filters.status} onChange={event => { setFilters(current => ({ ...current, status: event.target.value })); setPage(1) }}><option value="">All statuses</option><option value="active">Active</option><option value="suspended">Suspended</option></select></label>
      <button type="submit">Search</button>
    </form>
    <MutationState mutation={mutation} />
    <RequestState resource={users} loadingVariant="table" loadingLabel="Loading users…">
      {users.data && <div className="panel">
        {users.data.length ? <div className={adminStyles.scroll} tabIndex={0} role="region" aria-label="Users table"><table><thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Role</th><th scope="col">Status</th><th scope="col">Action</th></tr></thead><tbody>
          {users.data.map(user => <tr key={user.id}><th scope="row">{user.name}</th><td>{user.email}</td><td>{user.role}</td><td><span className={adminStyles.badge}>{user.status}</span></td><td>{user.id === currentUser.id ? 'Current account' : <button type="button" className="secondary" disabled={mutation.pending} onClick={() => changeStatus(user)}>{user.status === 'active' ? 'Suspend' : 'Reactivate'}</button>}</td></tr>)}
        </tbody></table></div> : <p>No users match these filters.</p>}
        <Pagination page={page} pageCount={users.meta?.last_page ?? 1} setPage={setPage} />
      </div>}
    </RequestState>
  </section>
}
