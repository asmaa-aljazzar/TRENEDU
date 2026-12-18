import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useResource } from '../../hooks/useApi'
import { Heading, Pagination, RequestState } from '../../components/shared/ui'
import { base, taskPath } from '../../features/submissions/routes'

export function SubmissionQueue() {
  const { course, lesson, task } = useParams()
  const [page, setPage] = useState(1)
  const scoped = Boolean(task)
  const resource = useResource(scoped ? taskPath(course, lesson, task) + '/submissions?page=' + page
    : '/instructor/dashboard')
  const rows = scoped ? resource.data : resource.data?.pending_submissions
  return <>
    <Heading label="Creator’s Studio / Instructor" title="Review student submissions">
      {scoped ? 'Review attempts for this assessment.' : 'Open pending work from your courses.'}
    </Heading>
    <RequestState resource={resource}><section className="panel">
      {rows?.length ? <ul className="record-list">{rows.map(row => {
        const href = base + '/' + (course || row.course_id) + '/' + (lesson || row.lesson_id) + '/' + (task || row.task_id)
        return <li key={row.id} className="spread">
          <div><strong>{row.task_title || 'Student #' + row.student_id}</strong>
            <p>{row.course_title && row.course_title + ' · '}Attempt {row.attempt_number} · {row.status || 'Pending'}</p>
          </div>
          <Link className="button secondary" to={href + '/' + row.id}>Review submission</Link>
        </li>
      })}</ul> : <p>No submissions to review.</p>}
      <Pagination page={page} pageCount={resource.meta?.last_page ?? 1} setPage={setPage} />
    </section></RequestState>
  </>
}
