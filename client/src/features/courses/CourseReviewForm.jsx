import Dropdown from '../../components/shared/Dropdown'
import { MutationState, RequestState } from '../../components/shared/ui'
import { useMutation, useResource } from '../../hooks/useApi'
import { api, authApi } from '../../services/api'

export function CourseReviewForm({ courseId, refreshKey, inline = false, onSaved }) {
  const coursePath = `/student/courses/${courseId}`
  const status = useResource(`${coursePath}/review-status`, false, refreshKey)
  const { can_review: canReview, review } = status.data ?? {}
  const mutation = useMutation()

  async function save(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const values = { rating: Number(fields.get('rating')), comment: String(fields.get('comment')).trim() || null }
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
    <Dropdown label="Rating" name="rating" defaultValue={review?.rating ?? ''} required>
      <option value="" disabled>Select a rating</option>
      {[5, 4, 3, 2, 1].map(rating => <option key={rating} value={rating}>{rating} / 5</option>)}
    </Dropdown>
    <label>Review (optional)<textarea name="comment" maxLength={2000} defaultValue={review?.comment ?? ''} /></label>
    <button type="submit" disabled={mutation.pending}>{review ? 'Update review' : 'Post review'}</button>
    <MutationState mutation={mutation} />
  </form>

  return <RequestState resource={status} loadingLabel="Checking review access…" compact>
    {status.data && (canReview ? inline ? <details className="[&>summary]:cursor-pointer [&>summary]:list-none [&>form]:mt-[.85rem]">
      <summary className="button secondary">{review ? 'Edit your course rating' : 'Rate this course'}</summary>
      {form}
    </details> : form : <p>Complete a lesson in this course to leave a rating and review.</p>)}
  </RequestState>
}
