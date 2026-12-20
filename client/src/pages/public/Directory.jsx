import { useState } from 'react'
import { Heading, RequestState } from '../../components/shared/ui'
import { useDirectory } from '../../features/instructors/useDirectory'
import { InstructorCard } from '../../features/instructors/InstructorCard'
import './Directory.css'

export function Directory() {
  const [query, setQuery] = useState('')
  const directory = useDirectory()
  const search = query.trim().toLowerCase()
  const matches = directory.profiles.filter(profile => profile.name.toLowerCase().includes(search))
  return <div className="container instructor-directory">
    <Heading label="Instructors" title="Meet your instructors">Explore the creators behind our courses.</Heading>
    <label className="instructor-directory__search">
      Search instructors
      <input type="search" placeholder="Search by name" value={query} onChange={event => setQuery(event.target.value)} />
    </label>
    <RequestState resource={directory} loadingVariant="cards" loadingLabel="Loading instructors…">
      {matches.length ? <div className="cards">
        {matches.map(profile => <InstructorCard key={profile.id} profile={profile} showProfileLabel />)}
      </div> : <p role="status">No instructors found.</p>}
    </RequestState>
  </div>
}
