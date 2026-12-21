import { useState } from 'react'
import { Heading, MutationState, Pagination, RequestState } from '../../components/shared/ui'
import { useConfirmation } from '../../components/shared/confirmation/confirmationContext'
import { useAsyncAction, useResource } from '../../hooks/useApi'
import api from '../../services/api'
import { adminStyles } from './adminStyles'

function CourseLessons({ courseId }) {
  const lessons = useResource(`/admin/courses/${courseId}/lessons`, true)
  return <RequestState resource={lessons} loadingLabel="Loading lessons…">
    {lessons.data?.length ? <ol>{lessons.data.map(lesson => <li key={lesson.id}>
      <strong>{lesson.title}</strong>
      {lesson.content && <p>{lesson.content}</p>}
      {lesson.youtube_id && <a href={`https://www.youtube.com/watch?v=${encodeURIComponent(lesson.youtube_id)}`} target="_blank" rel="noreferrer">Watch lesson video</a>}
    </li>)}</ol> : lessons.data && <p>This course has no lessons.</p>}
  </RequestState>
}

export default function AdminCourseApprovals() {
  const [page, setPage] = useState(1)
  const [selectedId, setSelectedId] = useState(null)
  const courses = useResource(`/admin/courses?status=pending_review&per_page=9&page=${page}`)
  const mutation = useAsyncAction()
  const confirm = useConfirmation()

  async function decide(course, status) {
    const publish = status === 'published'
    const action = publish ? 'Publish' : 'Reject'
    if (!await confirm({
      title: `${action} ${course.title}?`,
      message: publish ? 'This course will appear in the student catalog.' : 'The course will be returned to the instructor as rejected.',
      confirmLabel: action,
    })) return
    const result = await mutation.run(() => api.patch(`/admin/courses/${course.id}`, { status }), `Course ${status}.`)
    if (result) {
      setSelectedId(null)
      if (page > 1 && courses.data.length === 1) setPage(page - 1)
      else courses.reload()
    }
  }

  return <section className={adminStyles.page}>
    <Heading label="Admin workspace" title="Course approvals">Review courses submitted by instructors.</Heading>
    <MutationState mutation={mutation} />
    <RequestState resource={courses} loadingVariant="cards" loadingLabel="Loading courses…">
      {courses.data && <>
        {courses.data.length ? <div className={adminStyles.cards}>
          {courses.data.map(course => <article className="panel" key={course.id}>
            <h2>{course.title}</h2>
            {course.instructor?.name && <p>{course.instructor.name}</p>}
            <p>{course.description}</p>
            <div className="actions">
              <button type="button" className="secondary" aria-expanded={selectedId === course.id} onClick={() => setSelectedId(selectedId === course.id ? null : course.id)}>
                {selectedId === course.id ? 'Hide lessons' : 'View lessons'}
              </button>
              <button type="button" disabled={mutation.pending} onClick={() => decide(course, 'published')}>Publish</button>
              <button type="button" className="secondary" disabled={mutation.pending} onClick={() => decide(course, 'rejected')}>Reject</button>
            </div>
            {selectedId === course.id && <CourseLessons courseId={course.id} />}
          </article>)}
        </div> : <p className="panel">No courses are waiting for review.</p>}
        <Pagination page={page} pageCount={courses.meta?.last_page ?? 1} setPage={setPage} />
      </>}
    </RequestState>
  </section>
}
