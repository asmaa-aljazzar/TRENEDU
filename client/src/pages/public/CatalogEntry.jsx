import { Heading, RequestState } from '../../components/shared/ui'
import { useDirectory } from '../../features/instructors/useDirectory'
import { CourseCard } from '../../features/courses/CourseCard'

// The catalog owner can replace these routes without changing instructor links.
export function CatalogEntry() {
  const directory = useDirectory()
  return <div className="container">
    <Heading label="Course catalog" title="Explore courses" />
    <RequestState resource={directory}><div className="cards">{directory.courses.map(course =>
      <CourseCard key={course.id} course={course} />)}</div>
      {directory.courses.length === 0 && <p>No published courses yet.</p>}</RequestState>
  </div>
}
