import PagedRecords from "../../components/shared/PagedRecords";
import { useState } from 'react'
import { Heading, RequestState } from '../../components/shared/ui'
import { useDirectory } from '../../features/instructors/useDirectory'
import { InstructorCard } from '../../features/instructors/InstructorCard'

export function Directory() {
  const [query, setQuery] = useState('')
  const directory = useDirectory()
  const search = query.trim().toLowerCase()
  const matches = directory.profiles.filter(profile => profile.name.toLowerCase().includes(search))
  return <div className="container mx-auto w-[min(1180px,92%)]! py-[clamp(1.5rem,4vw,3.5rem)] max-w-[80rem] pt-[clamp(2rem,4vw,3.5rem)] pb-[clamp(3rem,6vw,5rem)] [&_.heading]:mb-6 [&_.heading]:border-0 [&_.heading]:pb-0 [&_.heading_h1]:text-[clamp(2rem,5vw,3rem)]">
    <Heading label="Instructors" title="Meet your instructors">Explore the creators behind our courses.</Heading>
    <label className="mb-6 max-w-[26rem] [&_input]:rounded-none">
      Search instructors
      <input type="search" placeholder="Search by name" value={query} onChange={event => setQuery(event.target.value)} />
    </label>
    <RequestState resource={directory} loadingVariant="cards" loadingLabel="Loading instructors…">
      {matches.length ? <PagedRecords key={search} items={matches}>{rows => <div className="cards grid-cols-1 gap-4 min-[541px]:grid-cols-2 min-[861px]:grid-cols-3">
        {rows.map(profile => <InstructorCard key={profile.id} profile={profile} showProfileLabel directory />)}
      </div>}</PagedRecords> : <p role="status">No instructors found.</p>}
    </RequestState>
  </div>
}
