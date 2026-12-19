import { Link, useParams } from 'react-router-dom'
import { useResource } from '../../hooks/useApi'
import { Heading, RequestState } from '../../components/shared/ui'

export function CourseEntry() {
  const { slug } = useParams()
  const course = useResource('/courses/' + encodeURIComponent(slug))
  return <div className="container">
    <Link to="/courses">← All courses</Link>
    <RequestState resource={course}>
      {course.data && <>
        <Heading label={course.data.category?.name} title={course.data.title}>{course.data.description}</Heading>
        {course.data.instructor && (course.data.instructor.has_public_profile
          ? <Link to={'/instructors/' + course.data.instructor.id}>{course.data.instructor.name}</Link>
          : <p>{course.data.instructor.name}</p>)}
        <CoursePlayerLink courseId={course.data.id} />
      </>}
    </RequestState>
  </div>
}

function CoursePlayerLink({ courseId }) {
  const session = useResource('/user')
  const lessons = useResource(session.data?.role === 'student'
    ? `/student/courses/${courseId}/lessons?per_page=1`
    : null)
  const firstLesson = lessons.data?.[0]

  return firstLesson && <div className="actions">
    <Link className="button" to={`/student/courses/${courseId}/lessons/${firstLesson.id}`}>
      Open course lessons
    </Link>
  </div>
}
