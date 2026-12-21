import { Link, useLocation, useParams } from 'react-router-dom'
import { useAsyncAction, useResource } from '../../hooks/useApi'
import { Heading, MutationState, RequestState } from '../../components/shared/ui'
import { api, authApi } from '../../services/api'
import { isVerificationRequired } from '../../features/student/studentVerification'
import CourseLessonLinks from '../../components/student/CourseLessons/CourseLessonLinks'
import { formatStudyTime } from '../../components/student/CourseLessons/formatStudyTime'
import { courseLanguages, courseLevels } from '../../features/courses/coursePresentation'
import { CourseCover } from '../../features/courses/CourseCover'
import { formatAmount } from '../../features/payments/paymentView'
import { studentLessonLinks } from '../student/studentLessonPaths'

export function CourseEntry({ catalogPath = '/courses' }) {
  const { slug } = useParams()
  const { state } = useLocation()
  const studentView = catalogPath === '/student/browse'
  const fromMyCourses = studentView && state?.fromMyCourses
  const coursePath = '/courses/' + encodeURIComponent(slug)
  const course = useResource(coursePath)
  const instructor = course.data?.instructor
  return <div className={studentView ? 'container w-[92%] pt-[1.35rem]' : 'container'}>
    <Link className="button secondary" to={fromMyCourses ? '/student/my-courses' : catalogPath}>
      {fromMyCourses ? '← My Courses' : '← All courses'}
    </Link>
    {course.error?.response?.status === 404 ? <section className="panel mt-5" role="status">
      <h1>Course not found</h1>
      <p>Check the course link or browse the catalog for another course.</p>
      <Link className="button secondary" to={catalogPath}>Browse courses</Link>
    </section> : <RequestState resource={course}>
      {course.data && <>
        <div className="mt-5 grid items-center gap-[clamp(1rem,3vw,2.5rem)] min-[48rem]:has-[.course-entry__cover]:grid-cols-[42%_minmax(0,1fr)]">
          <CourseCover course={course.data} className="course-entry__cover min-[48rem]:aspect-[3/2] min-[48rem]:rounded-[var(--panel-radius)]" />
          <div className="min-w-0 break-words [&>.heading]:mb-[.9rem] [&>.heading]:border-0 [&>.heading]:p-0 [&_h1]:text-[clamp(1.85rem,3vw,2.5rem)]">
            <Heading label={course.data.category?.name} title={course.data.title}>{course.data.description}</Heading>
            {instructor && (instructor.has_public_profile
              ? <Link className="button secondary group inline-flex max-w-full min-w-0 flex-wrap items-center justify-start gap-x-[.55rem] gap-y-1 whitespace-normal text-start break-words" to={'/instructors/' + instructor.id}>
                  <span className="text-xs font-semibold text-[var(--muted)]">Course instructor</span>
                  <strong>{instructor.name}</strong>
                  <span className="text-[.8rem] text-[var(--wine)] group-hover:underline">View instructor profile <span aria-hidden="true">→</span></span>
                </Link>
              : <div className="inline-grid max-w-full min-w-0 justify-items-start gap-[.2rem] text-start break-words">
                  <span className="text-xs font-semibold text-[var(--muted)]">Course instructor</span>
                  <strong>{instructor.name}</strong>
                </div>)}
            <dl className="mt-[.85rem] flex flex-wrap gap-[.55rem] [&>div]:grid [&>div]:min-w-[min(7rem,100%)] [&>div]:gap-[.2rem] [&>div]:rounded-[var(--control-radius)] [&>div]:border [&>div]:border-[var(--line)] [&>div]:bg-[var(--paper)] [&>div]:px-3 [&>div]:py-[.55rem] [&_dt]:text-xs [&_dt]:font-bold [&_dt]:text-[var(--muted)] [&_dd]:m-0 [&_dd]:break-words [&_dd]:font-bold" aria-label="Course details">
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
    </RequestState>}
  </div>
}

function CourseAccessPanel({ title, children, feedback }) {
  return <section className="panel mt-[clamp(1.25rem,3vw,2rem)]" aria-labelledby="course-access-title">
    <div className="flex flex-wrap items-center justify-between gap-3 [&_h2]:m-0 [&_p]:mt-[.3rem] [&_p]:mb-0 [&_p]:text-[var(--muted)]">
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
  const enrollment = useAsyncAction()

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

  return <section className="panel mt-[clamp(1.25rem,3vw,2rem)]" aria-labelledby="course-lessons-title">
    <div className="flex flex-wrap items-center justify-between gap-3 [&_h2]:m-0">
      <div>
        <div className="flex flex-wrap items-center gap-x-[.7rem] gap-y-2">
          <h2 id="course-lessons-title">Course lessons</h2>
          <span className={hasAccess ? 'rounded-[var(--control-radius)] bg-[var(--success-surface)] px-[.55rem] py-[.2rem] text-[.8rem] font-bold text-[var(--success)]' : 'rounded-[var(--control-radius)] bg-[var(--canvas)] px-[.55rem] py-[.2rem] text-[.8rem] font-bold text-[var(--muted)]'}>
            {hasAccess ? 'Enrolled' : 'Preview'}
          </span>
        </div>
        <p className="mt-[.3rem] mb-0 text-sm text-[var(--muted)]">
          {lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'}
          {minutes > 0 && <> · {formatStudyTime(minutes)} estimated study time</>}
        </p>
        {hasAccess && firstLesson && (
          <p className="mt-[.3rem] mb-0 text-sm text-[var(--muted)]">{completedCount} of {lessons.length} lessons completed</p>
        )}
      </div>
      {actionLesson?.path && <div className="actions m-0 gap-[.65rem] max-[48rem]:w-full max-[48rem]:[&_.button]:flex-[1_1_10rem]">
        {hasAccess && !resumeLesson && (
          <Link className="button secondary" to={`/student/courses/${courseId}/certificate`}>View certificate</Link>
        )}
        <Link className="button" to={actionLesson.path}>
          {actionLabel} <span aria-hidden="true">→</span>
        </Link>
      </div>}
    </div>
    {firstLesson ? <CourseLessonLinks lessons={lessons} className="mt-4" />
      : <p>Lessons will appear here when they’re available.</p>}
  </section>
}
