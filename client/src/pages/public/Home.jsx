import { Link } from 'react-router-dom'
import { RequestState } from '../../components/shared/ui'
import { useDirectory } from '../../features/instructors/useDirectory'
import { InstructorCard } from '../../features/instructors/InstructorCard'
import { CourseCard } from '../../features/courses/CourseCard'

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
