import { Link } from 'react-router-dom'
import { errorText } from '../../services/api'
import Skeleton from './loading/Skeleton'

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
  if (resource.error) return <section className="panel request-error">
    <p role="alert">{errorText(resource.error)}</p>
    <button type="button" className="secondary" onClick={resource.reload}>Try again</button>
  </section>
  return resource.loading ? <div className="request-loading">
    <p role="status">Loading…</p>
    <Skeleton width="min(100%, 18rem)" />
  </div> : children
}

export function MutationState({ mutation }) {
  if (mutation.error) return <p role="alert" className="error">{errorText(mutation.error)}</p>
  if (mutation.pending) return <p role="status">Working…</p>
  return null
}

export function Pagination({ page, pageCount, setPage }) {
  if (pageCount < 2) return null
  return <nav className="actions" aria-label="Pagination">
    <button className="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
    <span>Page {page} of {pageCount}</span>
    <button className="secondary" disabled={page >= pageCount} onClick={() => setPage(page + 1)}>Next</button>
  </nav>
}
