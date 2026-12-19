import { Link, useParams } from 'react-router-dom'
import { useMutation, useResource } from '../../hooks/useApi'
import { Heading, MutationState, RequestState } from '../../components/shared/ui'
import { api, authApi } from '../../services/api'
import { isVerificationRequired } from '../../features/student/studentVerification'

export function CourseEntry() {
  const { slug } = useParams()
  const coursePath = '/courses/' + encodeURIComponent(slug)
  const course = useResource(coursePath)
  return <div className="container">
    <Link to="/courses">← All courses</Link>
    <RequestState resource={course}>
      {course.data && <>
        <Heading label={course.data.category?.name} title={course.data.title}>{course.data.description}</Heading>
        {course.data.instructor && (course.data.instructor.has_public_profile
          ? <Link to={'/instructors/' + course.data.instructor.id}>{course.data.instructor.name}</Link>
          : <p>{course.data.instructor.name}</p>)}
        <CourseActions key={course.data.id} course={course.data} coursePath={coursePath} />
      </>}
    </RequestState>
  </div>
}

function CourseActions({ course, coursePath }) {
  const session = useResource('/user')
  const enrollment = useMutation()
  const user = session.data
  const eligible = ['student', 'instructor'].includes(user?.role) && user.id !== course.instructor?.id
  const lessons = useResource(eligible ? `/student/courses/${course.id}/lessons?per_page=1` : null)

  async function enroll() {
    if (enrollment.pending) return
    const enrolled = await enrollment.run(async () => {
      await authApi.get('/sanctum/csrf-cookie')
      await api.post(`/student/courses/${course.id}/enrollments`)
      return true
    }, 'You are enrolled.')
    if (enrolled) lessons.reload()
  }

  if (session.error?.response?.status === 401) {
    return <Link className="button" to="/login" state={{ from: coursePath }}>
      {course.is_free ? 'Log in to enroll' : 'Log in to purchase'}
    </Link>
  }

  if (isVerificationRequired(session.error)) {
    return <Link className="button" to="/verify-email" state={{ from: coursePath }}>Verify your email</Link>
  }

  if (!user) return <RequestState resource={session} />
  if (!eligible) return null

  if (lessons.data) {
    const firstLesson = lessons.data[0]
    return firstLesson
      ? <Link className="button" to={`/student/courses/${course.id}/lessons/${firstLesson.id}`}>
          Open course lessons
        </Link>
      : <p>You are enrolled. Lessons will appear here when available.</p>
  }

  if (lessons.error?.response?.status !== 403) {
    return <RequestState resource={lessons} />
  }

  return <div className="actions">
    {course.is_free
      ? <button className="button" type="button" onClick={enroll} disabled={enrollment.pending}>
          {enrollment.pending ? 'Enrolling…' : 'Enroll for free'}
        </button>
      : <Link className="button" to={coursePath + '/checkout'}>Continue to checkout</Link>}
    <MutationState mutation={enrollment} />
  </div>
}
