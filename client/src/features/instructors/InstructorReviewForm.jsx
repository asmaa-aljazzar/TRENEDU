import { useState } from 'react'
import { Link } from 'react-router-dom'
import Dropdown from '../../components/shared/Dropdown'
import { RequestState } from '../../components/shared/ui'
import { useResource } from '../../hooks/useApi'
import { CourseReviewForm } from '../courses/CourseReviewForm'

export function InstructorReviewForm({ courses, returnPath, onSaved }) {
  const session = useResource('/user')
  const canReview = ['student', 'instructor'].includes(session.data?.role)
  const enrollments = useResource(canReview ? '/student/enrollments' : null, true)
  const [selected, setSelected] = useState(null)

  if (session.error?.response?.status === 401) {
    return <Link className="button secondary" to="/login" state={{ from: returnPath }}>Log in to review</Link>
  }

  return <RequestState resource={session} loadingLabel="Checking your account…" compact>
    {canReview ? <RequestState resource={enrollments} loadingLabel="Finding eligible courses…" compact>
      {enrollments.data && <EnrolledReviews courses={courses.filter(course => enrollments.data.some(row =>
        row.course_id === course.id && ['active', 'completed'].includes(row.status) && !row.revoked_at))}
        selected={selected} onSelect={setSelected} onSaved={onSaved} />}
    </RequestState> : <p>Reviews are available to learners enrolled in this instructor’s courses.</p>}
  </RequestState>
}

function EnrolledReviews({ courses, selected, onSelect, onSaved }) {
  if (!courses.length) return <p>Enroll in one of this instructor’s courses to leave a review.</p>

  const courseId = courses.find(course => String(course.id) === selected)?.id ?? courses[0].id
  return <>
    {courses.length > 1 && <Dropdown label="Course" value={courseId} onChange={onSelect}>
      {courses.map(course => <option key={course.id} value={course.id}>{course.title}</option>)}
    </Dropdown>}
    <CourseReviewForm key={courseId} courseId={courseId} onSaved={onSaved} />
  </>
}
