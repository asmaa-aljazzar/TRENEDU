import { Link } from 'react-router-dom'
import { errorText } from '../../services/api'

export function Brand() {
  return <Link className="brand" to="/"><span aria-hidden="true">⛶</span> TRENEDU.</Link>
}

export function Heading({ label, title, children }) {
  return <header className="heading">
    <p className="eyebrow">{label}</p>
    <h1>{title}</h1>
    {children && <p>{children}</p>}
  </header>
}

export function RequestState({ resource, children }) {
  if (resource.error) return <section className="panel" role="alert">
    <p>{errorText(resource.error)}</p>
    <button type="button" className="secondary" onClick={resource.reload}>Try again</button>
  </section>
  return resource.loading ? <p role="status">Loading…</p> : children
}

export function MutationState({ mutation, success }) {
  if (mutation.error) return <p role="alert" className="error">{errorText(mutation.error)}</p>
  if (mutation.pending) return <p role="status">Working…</p>
  return mutation.success && success ? <p role="status" className="badge">{success}</p> : null
}

export function Pagination({ page, pageCount, setPage }) {
  if (pageCount < 2) return null
  return <nav className="actions" aria-label="Pagination">
    <button className="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
    <span>Page {page} of {pageCount}</span>
    <button className="secondary" disabled={page >= pageCount} onClick={() => setPage(page + 1)}>Next</button>
  </nav>
}
