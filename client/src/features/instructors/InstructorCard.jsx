import { Link } from 'react-router-dom'
import { initials } from './initials'

export function InstructorCard({ profile, heading: Heading = 'h2', showProfileLabel = false, directory = false }) {
  return <article className={directory ? 'panel teacher grid-cols-1 grid-rows-[auto_1fr_auto] items-start gap-4 rounded-none p-0 pb-4 shadow-none' : 'panel teacher'}>
    <span className={directory ? 'initials aspect-[4/3] w-full rounded-none font-[var(--heading-font)] text-[clamp(2rem,5vw,4rem)] [&_img]:aspect-auto [&_img]:h-full [&_img]:object-[center_35%]' : 'initials'} aria-hidden="true">
      {profile.avatar_url ? <img src={profile.avatar_url} alt="" loading="lazy" /> : initials(profile.name)}
    </span>
    <div className={directory ? 'mx-4 [&_h2]:mb-1 [&_h2]:break-words [&_h2]:text-[1.375rem]' : ''}>
      <Heading>{profile.name}</Heading>
      <p>{profile.published_courses_count} published {profile.published_courses_count === 1 ? 'course' : 'courses'}</p>
    </div>
    <Link className={directory ? 'button secondary mx-4 justify-self-start rounded-none' : 'button secondary'} aria-label={`View profile for ${profile.name}`} to={'/instructors/' + profile.id}>
      {showProfileLabel ? 'View profile' : <span aria-hidden="true">↗</span>}
    </Link>
  </article>
}
