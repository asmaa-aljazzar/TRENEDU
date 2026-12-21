import { Link } from 'react-router-dom'
import { errorText } from '../../services/api'
import LoadingState from './loading/LoadingState'

export function Brand({ className = '' }) {
  return <Link className={`brand ${className}`.trim()} to="/"><span aria-hidden="true">⛶</span> TRENEDU.</Link>
}

export function Heading({ label, title, children }) {
  return <header className="heading">
    <p className="eyebrow">{label}</p>
    <h1>{title}</h1>
    {children && <p>{children}</p>}
  </header>
}

export function RequestState({ resource, children, loadingVariant, loadingLabel, compact = false }) {
  if (resource.error) return <div className="panel request-error">
    <p role="alert">{errorText(resource.error)}</p>
    <button type="button" className="secondary" onClick={resource.reload}>Try again</button>
  </div>
  return resource.loading
    ? <LoadingState label={loadingLabel} variant={loadingVariant} compact={compact} />
    : children
}

export function MutationState({ mutation, showPending = true }) {
  if (mutation.error) return <p role="alert" className="error">{errorText(mutation.error)}</p>
  if (mutation.pending && showPending) return <LoadingState label="Working…" compact />
  return null
}

export function Pagination({ page, pageCount, setPage }) {
  if (page > pageCount) return <button type="button" className="secondary" onClick={() => setPage(pageCount)}>Back to last page</button>
  if (pageCount < 2) return null
  return <nav className="actions" aria-label="Pagination">
    <button type="button" className="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
    <span>Page {page} of {pageCount}</span>
    <button type="button" className="secondary" disabled={page >= pageCount} onClick={() => setPage(page + 1)}>Next</button>
  </nav>
}
