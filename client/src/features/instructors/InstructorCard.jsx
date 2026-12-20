import { Link } from 'react-router-dom'
import { initials } from './initials'

export function InstructorCard({ profile, heading: Heading = 'h2', showProfileLabel = false }) {
  return <article className="panel teacher">
    <span className="initials" aria-hidden="true">
      {profile.avatar_url ? <img src={profile.avatar_url} alt="" loading="lazy" /> : initials(profile.name)}
    </span>
    <div>
      <Heading>{profile.name}</Heading>
      <p>{profile.published_courses_count} published {profile.published_courses_count === 1 ? 'course' : 'courses'}</p>
    </div>
    <Link className="button secondary" aria-label={`View profile for ${profile.name}`} to={'/instructors/' + profile.id}>
      {showProfileLabel ? 'View profile' : <span aria-hidden="true">↗</span>}
    </Link>
  </article>
}
