import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, Outlet, useParams } from 'react-router-dom'
import { useResource } from './api'
import { loadDirectory } from './instructorsSlice'
import { Brand, Heading, RequestState } from './ui'

export function PublicLayout() {
  return <>
    <header className="site-header">
      <Brand />
      <nav aria-label="Main navigation">
        <Link to="/">Explore</Link><Link to="/courses">Courses</Link>
        <Link to="/instructors">Instructors</Link><Link to="/instructor/profile">My Studio</Link>
      </nav>
      <Link className="button secondary" to="/login">Log in</Link>
    </header>
    <main><Outlet /></main>
    <footer><Brand /><Link to="/instructors">Find an instructor</Link></footer>
  </>
}

function useDirectory() {
  const dispatch = useDispatch()
  const directory = useSelector(state => state.instructors)
  useEffect(() => { dispatch(loadDirectory()) }, [dispatch])
  return { ...directory, loading: ['idle', 'loading'].includes(directory.status),
    error: directory.error && new Error(directory.error), reload: () => dispatch(loadDirectory()) }
}

const initials = name => name.split(/\s+/).slice(0, 2).map(word => word[0]).join('')

function InstructorCard({ profile }) {
  return <article className="panel teacher">
    <span className="initials" aria-hidden="true">{initials(profile.name)}</span>
    <div>
      <h3><Link to={'/instructors/' + profile.id}>{profile.name}</Link></h3>
      <p>{profile.courses.length} published {profile.courses.length === 1 ? 'course' : 'courses'}</p>
    </div>
    <Link aria-label={'View ' + profile.name} to={'/instructors/' + profile.id}>↗</Link>
  </article>
}

function CourseCard({ course }) {
  const price = course.is_free ? 'Free' : new Intl.NumberFormat('en', {
    style: 'currency', currency: course.currency,
  }).format(course.price)
  return <article className="panel course-card">
    <p className="eyebrow">{course.category?.name || course.level}</p>
    <h3><Link to={'/courses/' + course.slug}>{course.title}</Link></h3>
    <p>{course.instructor?.name} · {course.level}</p>
    <p>{course.excerpt}</p>
    <div className="spread"><strong>{price}</strong><Link to={'/courses/' + course.slug}>View course ↗</Link></div>
  </article>
}

export function Home() {
  const directory = useDirectory()
  return <>
    <section className="hero">
      <div className="hero-copy">
        <p className="eyebrow">Beyond the frame</p>
        <h1>DON’T JUST<br />CONSUME.<br /><em>CREATE.</em></h1>
        <p>The creative academy for photographers, filmmakers and visual storytellers.</p>
        <div className="actions"><Link className="button" to="/courses">Explore courses</Link>
          <Link className="button secondary" to="/login">Log in</Link></div>
      </div>
      <div className="hero-visual" aria-hidden="true"><div className="lens" /></div>
    </section>
    <div className="discipline-strip">Photography <span>✦</span> Filmmaking <span>✦</span> Editing</div>
    <div className="container">
      <section>
        <div className="spread"><h2>Featured courses</h2><Link to="/courses">Explore courses ↗</Link></div>
        <RequestState resource={directory}><div className="cards">{directory.courses.slice(0, 3).map(course =>
          <CourseCard key={course.id} course={course} />)}</div>
          {directory.courses.length === 0 && <p>No published courses yet.</p>}</RequestState>
      </section>
      <section>
        <div className="spread"><h2>Top instructors</h2><Link to="/instructors">All instructors ↗</Link></div>
        <RequestState resource={directory}><div className="cards">{directory.ids.slice(0, 3).map(id =>
          <InstructorCard key={id} profile={directory.profiles[id]} />)}</div>
          {directory.ids.length === 0 && <p>No instructors with published courses yet.</p>}</RequestState>
      </section>
    </div>
  </>
}

export function Directory() {
  const [query, setQuery] = useState('')
  const directory = useDirectory()
  const matches = directory.ids.map(id => directory.profiles[id]).filter(profile =>
    profile.name.toLowerCase().includes(query.trim().toLowerCase()))
  return <div className="container">
    <Heading label="Instructors" title="Meet your instructors">Explore the creators behind our courses.</Heading>
    <label className="search">Search instructors<input type="search" value={query} onChange={event => setQuery(event.target.value)} /></label>
    <RequestState resource={directory}>
      {matches.length ? <div className="cards">{matches.map(profile => <InstructorCard key={profile.id} profile={profile} />)}</div>
        : <p>No instructors found.</p>}
    </RequestState>
  </div>
}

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

export function CourseEntry() {
  const { slug } = useParams()
  const course = useResource('/api/courses/' + encodeURIComponent(slug))
  return <div className="container">
    <Link to="/courses">← All courses</Link>
    <RequestState resource={course}>
      {course.data && <>
        <Heading label={course.data.category?.name} title={course.data.title}>{course.data.description}</Heading>
        {course.data.instructor && <Link to={'/instructors/' + course.data.instructor.id}>{course.data.instructor.name}</Link>}
      </>}
    </RequestState>
  </div>
}
