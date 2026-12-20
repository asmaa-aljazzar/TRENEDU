import { useState } from 'react'
import { Link } from 'react-router-dom'
import Dropdown from '../../components/shared/Dropdown'
import { MutationState, RequestState } from '../../components/shared/ui'
import { useMutation, useResource } from '../../hooks/useApi'
import { api, authApi } from '../../services/api'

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
    <CourseReview key={courseId} courseId={courseId} onSaved={onSaved} />
  </>
}

function CourseReview({ courseId, onSaved }) {
  const path = `/student/courses/${courseId}/reviews`
  const reviews = useResource(path, true)
  const review = reviews.data?.find(entry => entry.is_mine)
  const mutation = useMutation()

  async function save(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const values = { rating: Number(fields.get('rating')), comment: String(fields.get('comment')).trim() || null }
    const saved = await mutation.run(async () => {
      await authApi.get('/sanctum/csrf-cookie')
      return review ? api.patch(`${path}/${review.id}`, values) : api.post(path, values)
    }, review ? 'Review updated.' : 'Review posted.')
    if (saved) onSaved()
  }

  return <RequestState resource={reviews} loadingLabel="Loading your review…" compact>
    <form onSubmit={save}>
      {review?.is_hidden && <p>Your review is hidden from the public profile.</p>}
      <Dropdown label="Rating" name="rating" defaultValue={review?.rating ?? ''} required>
        <option value="" disabled>Select a rating</option>
        {[5, 4, 3, 2, 1].map(rating => <option key={rating} value={rating}>{rating} / 5</option>)}
      </Dropdown>
      <label>Comment (optional)<textarea name="comment" maxLength={2000} defaultValue={review?.comment ?? ''} /></label>
      <button type="submit" disabled={mutation.pending}>{review ? 'Update review' : 'Post review'}</button>
      <MutationState mutation={mutation} />
    </form>
  </RequestState>
}
