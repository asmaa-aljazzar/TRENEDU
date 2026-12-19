import { useState } from 'react'
import { Heading, RequestState } from '../../components/shared/ui'
import { useDirectory } from '../../features/instructors/useDirectory'
import { InstructorCard } from '../../features/instructors/InstructorCard'

export function Directory() {
  const [query, setQuery] = useState('')
  const directory = useDirectory()
  const matches = directory.profiles.filter(profile =>
    profile.name.toLowerCase().includes(query.trim().toLowerCase()))
  return <div className="container">
    <Heading label="Instructors" title="Meet your instructors">Explore the creators behind our courses.</Heading>
    <label className="search">Search instructors<input type="search" value={query} onChange={event => setQuery(event.target.value)} /></label>
    <RequestState resource={directory} loadingVariant="cards" loadingLabel="Loading instructors…">
      {matches.length ? <div className="cards">{matches.map(profile => <InstructorCard key={profile.id} profile={profile} />)}</div>
        : <p>No instructors found.</p>}
    </RequestState>
  </div>
}
