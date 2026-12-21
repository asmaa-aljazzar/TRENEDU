import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useResource } from '../../hooks/useApi'
import { Heading, Pagination, RequestState } from '../../components/shared/ui'
import { taskPath } from '../../features/assessments/routes'
import { submissionsUrl } from '../../features/submissions/routes'

export function SubmissionQueue() {
  const { course, lesson, task } = useParams()
  const [params, setParams] = useSearchParams()
  const requestedPage = Number(params.get('page'))
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1
  const scoped = Boolean(task)
  const path = scoped ? `${taskPath(course, lesson, task)}/submissions` : '/instructor/submissions/pending'
  const resource = useResource(`${path}?per_page=15&page=${page}`)
  const rows = resource.data
  const pageCount = resource.meta?.last_page ?? 1
  return <>
    <Heading label="Creator’s Studio / Instructor" title="Review student submissions">
      {scoped ? 'Review attempts for this assessment.' : 'Open pending work from your courses.'}
    </Heading>
    <RequestState resource={resource} loadingVariant="table" loadingLabel="Loading submissions…"><section className="panel">
      {rows?.length ? <ul className="record-list">{rows.map(row => {
        const href = submissionsUrl(course || row.course_id, lesson || row.lesson_id, task || row.task_id)
        return <li key={row.id} className="spread">
          <div><strong>{row.student_name || 'Student #' + row.student_id}</strong>
            {row.task_title && <p>{row.task_title}</p>}
            {row.submitted_at && <p>Submitted <time dateTime={row.submitted_at}>{new Date(row.submitted_at).toLocaleString()}</time></p>}
            <p>{row.course_title && row.course_title + ' · '}Attempt {row.attempt_number} · {row.status || 'Pending'}</p>
          </div>
          <Link className="button secondary" to={href + '/' + row.id}>Review submission</Link>
        </li>
      })}</ul> : <p>No submissions to review.</p>}
      {page > pageCount ? <button className="secondary" onClick={() => setParams({ page: pageCount })}>Back to last page</button>
        : <Pagination page={page} pageCount={pageCount} setPage={next => setParams({ page: next })} />}
    </section></RequestState>
  </>
}
