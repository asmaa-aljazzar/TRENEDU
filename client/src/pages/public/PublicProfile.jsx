import { Link, useParams } from 'react-router-dom'
import { Heading, RequestState } from '../../components/shared/ui'
import { useDirectory } from '../../features/instructors/useDirectory'
import { CourseCard } from '../../features/courses/CourseCard'
import { initials } from '../../features/instructors/initials'

export function PublicProfile() {
  const { id } = useParams()
  const directory = useDirectory()
  const profile = directory.profiles[id]
  return <div className="container">
    <Link to="/instructors">← All instructors</Link>
    <RequestState resource={directory}>
      {profile ? <>
        <section className="public-profile">
          <div className="profile-portrait" aria-hidden="true">{initials(profile.name)}</div>
          <div>
            <Heading label="Instructor" title={profile.name} />
            <span className="badge">Published instructor</span>
            <p>{profile.courses.length} published {profile.courses.length === 1 ? 'course' : 'courses'}</p>
            <Link className="button" to={'/courses/' + profile.courses[0].slug}>View course</Link>
          </div>
        </section>
        <h2>Courses by {profile.name}</h2>
        <div className="cards">{profile.courses.map(course => <CourseCard key={course.id} course={course} />)}</div>
      </> : <h1>Instructor not found</h1>}
    </RequestState>
  </div>
}
