import PagedRecords from "../../components/shared/PagedRecords";
import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { RequestState } from '../../components/shared/ui'
import { useResource } from '../../hooks/useApi'
import { CourseCard } from '../../features/courses/CourseCard'
import { InstructorReviewForm } from '../../features/instructors/InstructorReviewForm'
import { initials } from '../../features/instructors/initials'
import './PublicProfile.css'

const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium' })

export function PublicProfile() {
  const { id } = useParams()
  const { pathname, hash } = useLocation()
  const [reviewingProfile, setReviewingProfile] = useState(null)
  const instructor = useResource('/instructors/' + encodeURIComponent(id))
  const profile = instructor.data
  const courses = useResource(profile && '/courses?instructor_id=' + profile.id, true)
  const writingReview = reviewingProfile === id || hash === '#write-instructor-review'

  return <div className="container instructor-public">
    <Link className="button secondary" to="/instructors">← All instructors</Link>
    {instructor.error?.response?.status === 404 ? <h1>Instructor not found</h1> : <RequestState resource={instructor}>
      {profile ? <>
        <section className="instructor-public__intro" aria-labelledby="instructor-name">
          <div className="instructor-public__portrait" aria-hidden="true">
            {profile.avatar_url ? <img src={profile.avatar_url} alt="" /> : initials(profile.name)}
          </div>
          <div className="instructor-public__bio">
            <p className="eyebrow">{profile.headline || 'Instructor'}</p>
            <h1 id="instructor-name">{profile.name}</h1>
            {profile.bio && <p className="instructor-public__description">{profile.bio}</p>}
            <p className="instructor-public__verified"><span aria-hidden="true">✓</span> Verified instructor</p>
            {profile.review_count > 0 ? <a className="instructor-public__rating" href="#instructor-reviews">
              <strong>{profile.average_rating.toFixed(1)} / 5</strong>
              <span className="instructor-public__stars" aria-hidden="true">★★★★★<span
                style={{ inlineSize: `${profile.average_rating * 20}%` }}>★★★★★</span></span>
              <span>{profile.review_count} learner {profile.review_count === 1 ? 'review' : 'reviews'}</span>
            </a> : <p className="instructor-public__no-rating">No learner reviews yet.</p>}
            {profile.published_courses_count > 0 && <div className="actions">
              <a className="button" href="#instructor-courses">View courses</a>
              <a className="button secondary" href="#write-instructor-review"
                onClick={() => setReviewingProfile(id)}>Rate instructor</a>
            </div>}
          </div>
        </section>
        <section className="instructor-public__reviews" id="instructor-reviews" aria-labelledby="instructor-reviews-title">
          <h2 id="instructor-reviews-title">Learner reviews</h2>
          {profile.recent_reviews?.length ? <ul>
            {profile.recent_reviews.map(review => <li key={review.id}>
              <div className="instructor-public__review-avatar" aria-hidden="true">{initials(review.author)}</div>
              <div className="instructor-public__review-body">
                <div className="instructor-public__review-heading">
                  <strong>{review.author}</strong>
                  {review.created_at && <time dateTime={review.created_at}>{dateFormat.format(new Date(review.created_at))}</time>}
                </div>
                <Link className="instructor-public__review-course" to={`/courses/${review.course.slug}`}>{review.course.title}</Link>
                {review.comment && <p>{review.comment}</p>}
              </div>
              <span className="instructor-public__review-score"><span aria-hidden="true">★</span> {review.rating} / 5</span>
            </li>)}
          </ul> : <p>No published reviews yet.</p>}
          {profile.review_count > profile.recent_reviews?.length && <p className="instructor-public__review-count">
            Showing the latest {profile.recent_reviews.length} of {profile.review_count} reviews.
          </p>}
          <div id="write-instructor-review" className="instructor-public__write" tabIndex={-1}>
            {writingReview && <section aria-labelledby="write-instructor-review-title">
              <h3 id="write-instructor-review-title">Review a course with {profile.name}</h3>
              <RequestState resource={courses} loadingLabel="Loading instructor courses…" compact>
                <InstructorReviewForm courses={courses.data ?? []} returnPath={pathname + '#write-instructor-review'}
                  onSaved={instructor.reload} />
              </RequestState>
            </section>}
          </div>
        </section>
        <section id="instructor-courses" className="instructor-public__courses" aria-labelledby="instructor-courses-title">
          <h2 id="instructor-courses-title">Courses by {profile.name}</h2>
          <RequestState resource={courses} loadingVariant="cards" loadingLabel="Loading instructor courses…">
            {courses.data?.length ? <PagedRecords key={id} items={courses.data}>{rows =>
              <div className="cards">{rows.map(course => <CourseCard key={course.id} course={course} heading="h3" />)}</div>
            }</PagedRecords>
              : <p>No published courses yet.</p>}
          </RequestState>
        </section>
      </> : null}
    </RequestState>}
  </div>
}
