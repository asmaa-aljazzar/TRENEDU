import { Link } from 'react-router-dom'
import { initials } from './initials'

export function InstructorCard({ profile, heading: Heading = 'h2' }) {
  return <article className="panel teacher">
    <span className="initials" aria-hidden="true">{initials(profile.name)}</span>
    <div>
      <Heading>{profile.name}</Heading>
      <p>{profile.published_courses_count} published {profile.published_courses_count === 1 ? 'course' : 'courses'}</p>
    </div>
    <Link className="button secondary" aria-label={'View ' + profile.name} to={'/instructors/' + profile.id}>↗</Link>
  </article>
}
