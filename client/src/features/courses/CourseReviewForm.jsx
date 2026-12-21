import { useState } from 'react'
import { MutationState, RequestState } from '../../components/shared/ui'
import { useAsyncAction, useResource } from '../../hooks/useApi'
import { api, authApi } from '../../services/api'

// Let learners score the course and instructor with the same accessible star control.
function Rating({ label, name, comment, review }) {
  const [value, setValue] = useState(review?.[name] ?? 0)
  const [hovered, setHovered] = useState(0)
  return <fieldset className="min-w-0">
    <legend className="font-bold break-words">{label}</legend>
    <div className="my-[.4rem] mb-[.85rem] flex" onMouseLeave={() => setHovered(0)}>
      {[1, 2, 3, 4, 5].map(star => <label key={star}
        className={`relative m-0 w-[min(20%,2.6rem)] cursor-pointer text-center font-sans text-[2rem] leading-[1.3] focus-within:outline-2 focus-within:outline-[var(--wine)] ${(hovered || value) >= star ? 'text-[var(--wine)]' : 'text-[var(--line)]'}`}
        onMouseEnter={() => setHovered(star)}>
        <input className="absolute inset-0 m-0 h-full w-full cursor-pointer opacity-0" type="radio" name={name} value={star}
          required aria-label={`${star} out of 5`} checked={value === star} onChange={() => setValue(star)} />
        <span aria-hidden="true">★</span>
      </label>)}
    </div>
    <label>Comment (optional)<textarea name={comment} rows={3} maxLength={2000} defaultValue={review?.[comment] ?? ''} /></label>
  </fieldset>
}

// Save the paired course and instructor review after completion grants access.
export function CourseReviewForm({ courseId, refreshKey, inline = false, onSaved }) {
  const coursePath = `/student/courses/${courseId}`
  const status = useResource(`${coursePath}/review-status`, false, refreshKey)
  const { can_review: canReview, review } = status.data ?? {}
  const mutation = useAsyncAction()

  // Save both ratings and optional comments in one review record.
  async function save(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const values = {
      rating: Number(fields.get('rating')), comment: String(fields.get('comment')).trim() || null,
      instructor_rating: Number(fields.get('instructor_rating')),
      instructor_comment: String(fields.get('instructor_comment')).trim() || null,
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
    <div className="mb-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] gap-4">
      <Rating label="Course" name="rating" comment="comment" review={review} />
      <Rating label={status.data?.instructor_name || 'Instructor'} name="instructor_rating" comment="instructor_comment" review={review} />
    </div>
    <button type="submit" disabled={mutation.pending}>{review ? 'Update review' : 'Post review'}</button>
    <MutationState mutation={mutation} />
  </form>

  return <RequestState resource={status} loadingLabel="Checking review access…" compact>
    {status.data && (canReview ? inline ? <details className="[&>summary]:cursor-pointer [&>summary]:list-none [&>form]:mt-[.85rem]">
      <summary className="button secondary">{review?.instructor_rating ? 'Edit ratings' : 'Rate course and instructor'}</summary>
      {form}
    </details> : form : <p>Complete all lessons to rate this course and instructor.</p>)}
  </RequestState>
}
