import { Link } from 'react-router-dom'
import { initials } from './initials'

export function InstructorCard({ profile }) {
  return <article className="panel teacher">
    <span className="initials" aria-hidden="true">{initials(profile.name)}</span>
    <div>
      <h3><Link to={'/instructors/' + profile.id}>{profile.name}</Link></h3>
      <p>{profile.published_courses_count} published {profile.published_courses_count === 1 ? 'course' : 'courses'}</p>
    </div>
    <Link aria-label={'View ' + profile.name} to={'/instructors/' + profile.id}>↗</Link>
  </article>
}
