import { Link, useLocation, useParams } from 'react-router-dom'
import { useMutation, useResource } from '../../hooks/useApi'
import { Heading, MutationState, RequestState } from '../../components/shared/ui'
import { api, authApi } from '../../services/api'
import { isVerificationRequired } from '../../features/student/studentVerification'
import CourseLessonLinks from '../../components/student/CourseLessonLinks'
import { formatStudyTime } from '../../components/student/LessonMetadata'
import { courseLanguages, courseLevels } from '../../features/courses/coursePresentation'
import { CourseCover } from '../../features/courses/CourseCover'
import { formatAmount } from '../../features/payments/paymentView'
import { studentLessonLinks } from '../student/studentLessonPaths'
import './CourseEntry.css'

export function CourseEntry({ catalogPath = '/courses' }) {
  const { slug } = useParams()
  const { state } = useLocation()
  const studentView = catalogPath === '/student/browse'
  const fromMyCourses = studentView && state?.fromMyCourses
  const coursePath = '/courses/' + encodeURIComponent(slug)
  const course = useResource(coursePath)
  const instructor = course.data?.instructor
  return <div className={studentView ? 'container student-course-entry' : 'container'}>
    <Link className="button secondary" to={fromMyCourses ? '/student/my-courses' : catalogPath}>
      {fromMyCourses ? '← My Courses' : '← All courses'}
    </Link>
    <RequestState resource={course}>
      {course.data && <>
        <CourseCover course={course.data} className="course-entry__cover" />
        <div className="course-entry__overview">
          <Heading label={course.data.category?.name} title={course.data.title}>{course.data.description}</Heading>
          {instructor && (instructor.has_public_profile
            ? <Link className="button secondary course-entry__instructor" to={'/instructors/' + instructor.id}>
                <span className="course-entry__instructor-role">Course instructor</span>
                <strong>{instructor.name}</strong>
                <span className="course-entry__profile-action">View instructor profile <span aria-hidden="true">→</span></span>
              </Link>
            : <div className="course-entry__instructor">
                <span className="course-entry__instructor-role">Course instructor</span>
                <strong>{instructor.name}</strong>
              </div>)}
        </div>
        <dl className="course-entry__facts" aria-label="Course details">
          <div>
            <dt>Language</dt>
            <dd>{courseLanguages[course.data.language] ?? course.data.language}</dd>
          </div>
          <div>
            <dt>Level</dt>
            <dd>{courseLevels[course.data.level] ?? course.data.level}</dd>
          </div>
          <div>
            <dt>Price</dt>
            <dd>{course.data.is_free ? 'Free' : formatAmount(course.data.price, course.data.currency)}</dd>
          </div>
        </dl>
        <CourseActions key={course.data.id} course={course.data} coursePath={catalogPath + '/' + encodeURIComponent(slug)} />
      </>}
    </RequestState>
  </div>
}

function CourseActions({ course, coursePath }) {
  const session = useResource('/user')
  const enrollment = useMutation()
  const user = session.data
  const eligible = ['student', 'instructor'].includes(user?.role) && user.id !== course.instructor?.id
  const lessons = useResource(eligible ? `/student/courses/${course.id}/lessons` : null, true, user?.id)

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

  if (!user) return <RequestState resource={session} loadingLabel="Checking your session…" compact />
  if (!eligible) return null

  // This endpoint returns lessons only after Laravel verifies enrollment for this course.
  if (Array.isArray(lessons.data)) {
    const lessonLinks = studentLessonLinks(course, lessons.data)
    const firstLesson = lessonLinks[0]
    const minutes = lessonLinks.reduce((total, lesson) => total + (lesson.study_minutes ?? 0), 0)
    return <section className="panel course-entry__lessons" aria-labelledby="course-lessons-title">
      <div className="course-entry__lessons-heading">
        <div>
          <h2 id="course-lessons-title">Course lessons</h2>
          {firstLesson && <p className="course-entry__curriculum-summary">
            {lessonLinks.length} {lessonLinks.length === 1 ? 'lesson' : 'lessons'}
            {minutes > 0 && <> · {formatStudyTime(minutes)} estimated study time</>}
          </p>}
        </div>
        {firstLesson && <Link className="button" to={firstLesson.path}>Open first lesson</Link>}
      </div>
      {firstLesson ? <CourseLessonLinks lessons={lessonLinks} />
        : <p>You’re enrolled. Lessons will appear here when they’re available.</p>}
    </section>
  }

  if (lessons.error?.response?.status !== 403) {
    return <RequestState resource={lessons} loadingLabel="Checking course access…" compact />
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
