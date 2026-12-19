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
      </>}
    </RequestState>
  </div>
}
