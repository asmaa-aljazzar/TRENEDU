import { Link, useParams } from 'react-router-dom'
import { Heading, RequestState } from '../../components/shared/ui'
import { useResource } from '../../hooks/useApi'
import { CourseCard } from '../../features/courses/CourseCard'
import { initials } from '../../features/instructors/initials'

export function PublicProfile() {
  const { id } = useParams()
  const instructor = useResource('/instructors/' + encodeURIComponent(id))
  const profile = instructor.data
  const courses = useResource(profile && '/courses?instructor_id=' + profile.id, true)
  return <div className="container">
    <Link className="button secondary" to="/instructors">← All instructors</Link>
    {instructor.error?.response?.status === 404 ? <h1>Instructor not found</h1> : <RequestState resource={instructor}>
      {profile ? <>
        <section className="public-profile">
          <div className="profile-portrait" aria-hidden="true">
            {profile.avatar_url ? <img src={profile.avatar_url} alt="" /> : initials(profile.name)}
          </div>
          <div>
            <Heading label="Instructor" title={profile.name} />
            {profile.headline && <p>{profile.headline}</p>}
            {profile.bio && <p className="preserve">{profile.bio}</p>}
          </div>
        </section>
        <h2>Courses by {profile.name}</h2>
        <RequestState resource={courses} loadingVariant="cards" loadingLabel="Loading instructor courses…">
          {courses.data?.length ? <div className="cards">{courses.data.map(course => <CourseCard key={course.id} course={course} />)}</div>
            : <p>No published courses yet.</p>}
        </RequestState>
      </> : null}
    </RequestState>}
  </div>
}
