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
        <div className="course-entry__intro">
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
          </div>
        </div>
        <CourseActions key={course.data.id} course={course.data} coursePath={catalogPath + '/' + encodeURIComponent(slug)} />
      </>}
    </RequestState>
  </div>
}

function CourseAccessPanel({ title, children, feedback }) {
  return <section className="panel course-entry__access" aria-labelledby="course-access-title">
    <div className="course-entry__access-content">
      <div>
        <h2 id="course-access-title">{title}</h2>
        <p>Enroll to unlock the lessons and course resources.</p>
      </div>
      <div className="actions">{children}</div>
    </div>
    {feedback}
  </section>
}

function CourseActions({ course, coursePath }) {
  const session = useResource('/user')
  const user = session.data
  const eligible = ['student', 'instructor'].includes(user?.role) && user.id !== course.instructor?.id
  const lessons = useResource(eligible ? `/student/courses/${course.id}/lessons` : null, true, user?.id)
  const hasAccess = Array.isArray(lessons.data)
  const curriculum = hasAccess ? studentLessonLinks(course, lessons.data) : (course.lesson_preview ?? [])

  return <>
    {!hasAccess && <EnrollmentAction course={course} coursePath={coursePath}
      session={session} eligible={eligible} lessons={lessons} />}
    <CourseCurriculum lessons={curriculum} hasAccess={hasAccess} courseId={course.id} />
  </>
}

function EnrollmentAction({ course, coursePath, session, eligible, lessons }) {
  const enrollment = useMutation()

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
    return <CourseAccessPanel title={course.is_free ? 'Free enrollment' : 'Course enrollment'}>
      <Link className="button" to="/login" state={{ from: coursePath }}>
        {course.is_free ? 'Log in to enroll' : 'Log in to purchase'}
      </Link>
    </CourseAccessPanel>
  }

  if (isVerificationRequired(session.error)) {
    return <CourseAccessPanel title="Verify your account to enroll">
      <Link className="button" to="/verify-email" state={{ from: coursePath }}>Verify your email</Link>
    </CourseAccessPanel>
  }

  if (!session.data) return <RequestState resource={session} loadingLabel="Checking your session…" compact />
  if (!eligible) return null

  if (lessons.error?.response?.status !== 403) {
    return <RequestState resource={lessons} loadingLabel="Checking course access…" compact />
  }

  return <CourseAccessPanel title={course.is_free ? 'Free enrollment' : 'Course enrollment'}
    feedback={<MutationState mutation={enrollment} />}>
    {course.is_free
      ? <button className="button" type="button" onClick={enroll} disabled={enrollment.pending}>
          {enrollment.pending ? 'Enrolling…' : 'Enroll for free'}
        </button>
      : <Link className="button" to={coursePath + '/checkout'}>Continue to checkout</Link>}
  </CourseAccessPanel>
}

function CourseCurriculum({ lessons, hasAccess, courseId }) {
  const minutes = lessons.reduce((total, lesson) => total + (lesson.study_minutes ?? 0), 0)
  const firstLesson = lessons[0]
  const completedCount = lessons.filter(lesson => lesson.is_completed).length
  const lastViewedIndex = lessons.findIndex(lesson => lesson.is_last_viewed)
  const resumeLesson = lessons.find((lesson, index) => index >= lastViewedIndex && !lesson.is_completed)
    ?? lessons.find(lesson => !lesson.is_completed)
  const actionLesson = resumeLesson ?? firstLesson
  const actionLabel = !resumeLesson ? 'Review lessons'
    : completedCount > 0 || lastViewedIndex >= 0 ? 'Continue lesson' : 'Open first lesson'

  return <section className="panel course-entry__lessons" aria-labelledby="course-lessons-title">
    <div className="course-entry__lessons-heading">
      <div>
        <div className="course-entry__curriculum-title">
          <h2 id="course-lessons-title">Course lessons</h2>
          <span className={hasAccess ? 'course-entry__enrolled' : 'course-entry__preview'}>
            {hasAccess ? 'Enrolled' : 'Preview'}
          </span>
        </div>
        <p className="course-entry__curriculum-summary">
          {lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'}
          {minutes > 0 && <> · {formatStudyTime(minutes)} estimated study time</>}
        </p>
        {hasAccess && firstLesson && (
          <p className="course-entry__curriculum-summary">{completedCount} of {lessons.length} lessons completed</p>
        )}
      </div>
      {actionLesson?.path && <div className="actions course-entry__lesson-actions">
        {hasAccess && !resumeLesson && (
          <Link className="button secondary" to={`/student/courses/${courseId}/certificate`}>View certificate</Link>
        )}
        <Link className="button" to={actionLesson.path}>
          {actionLabel} <span aria-hidden="true">→</span>
        </Link>
      </div>}
    </div>
    {firstLesson ? <CourseLessonLinks lessons={lessons} />
      : <p>Lessons will appear here when they’re available.</p>}
  </section>
}
