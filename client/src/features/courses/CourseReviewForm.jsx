import './CourseReviewForm.css'
import { MutationState, RequestState } from '../../components/shared/ui'
import { useMutation, useResource } from '../../hooks/useApi'
import { api, authApi } from '../../services/api'

function Rating({ label, name, comment, review }) {
  return <fieldset>
    <legend>{label}</legend>
    <div className="review-stars">
      {[1, 2, 3, 4, 5].map(value => <label key={value}>
        <input type="radio" name={name} value={value} required aria-label={`${value} out of 5`}
          defaultChecked={review?.[name] === value} />
        <span aria-hidden="true">★</span>
      </label>)}
    </div>
    <label>Comment (optional)<textarea name={comment} rows={3} maxLength={2000} defaultValue={review?.[comment] ?? ''} /></label>
  </fieldset>
}

export function CourseReviewForm({ courseId, refreshKey, inline = false, onSaved }) {
  const coursePath = `/student/courses/${courseId}`
  const status = useResource(`${coursePath}/review-status`, false, refreshKey)
  const { can_review: canReview, review } = status.data ?? {}
  const mutation = useMutation()

  async function save(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const values = {
      rating: Number(fields.get('rating')), comment: fields.get('comment').trim() || null,
      instructor_rating: Number(fields.get('instructor_rating')),
      instructor_comment: fields.get('instructor_comment').trim() || null,
    }
    const saved = await mutation.run(async () => {
      await authApi.get('/sanctum/csrf-cookie')
      const path = `${coursePath}/reviews`
      return review ? api.patch(`${path}/${review.id}`, values) : api.post(path, values)
    }, review ? 'Review updated.' : 'Review posted.')
    if (saved) {
      status.reload()
      onSaved?.()
    }
  }

  const form = <form onSubmit={save}>
    {review?.is_hidden && <p>Your review is hidden from public view.</p>}
    <div className="review-pair">
      <Rating label="Course" name="rating" comment="comment" review={review} />
      <Rating label={status.data?.instructor_name || 'Instructor'} name="instructor_rating" comment="instructor_comment" review={review} />
    </div>
    <button type="submit" disabled={mutation.pending}>{review ? 'Update review' : 'Post review'}</button>
    <MutationState mutation={mutation} />
  </form>

  return <RequestState resource={status} loadingLabel="Checking review access…" compact>
    {status.data && (canReview ? inline ? <details className="lesson-course-review__details">
      <summary className="button secondary">{review?.instructor_rating ? 'Edit ratings' : 'Rate course and instructor'}</summary>
      {form}
    </details> : form : <p>Complete all lessons to rate this course and instructor.</p>)}
  </RequestState>
}
