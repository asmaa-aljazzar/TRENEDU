import { Link, useOutletContext } from 'react-router-dom'
import { RequestState } from '../../components/shared/ui'
import { useResource } from '../../hooks/useApi'
import { InstructorCard } from '../../features/instructors/InstructorCard'
import { CourseCard } from '../../features/courses/CourseCard'

export function Home() {
  const account = useOutletContext()
  const courses = useResource('/courses?per_page=3')
  const instructors = useResource('/instructors?per_page=3')
  return <>
    <section className="hero">
      <div className="hero-copy">
        <p className="eyebrow">Beyond the frame</p>
        <h1>DON’T JUST<br />CONSUME.<br /><em>CREATE.</em></h1>
        <p>The creative academy for photographers, filmmakers and visual storytellers.</p>
        <div className="actions"><Link className="button" to="/courses">Explore courses</Link>
          {account && <Link className="button secondary" to={account.path}>{account.label}</Link>}</div>
      </div>
      <div className="hero-visual" aria-hidden="true"><div className="lens" /></div>
    </section>
    <div className="discipline-strip">Photography <span>✦</span> Filmmaking <span>✦</span> Editing</div>
    <div className="container">
      <section>
        <div className="spread"><h2>Featured courses</h2><Link to="/courses">Explore courses ↗</Link></div>
        <RequestState resource={courses}><div className="cards">{courses.data?.map(course =>
          <CourseCard key={course.id} course={course} />)}</div>
          {courses.data?.length === 0 && <p>No published courses yet.</p>}</RequestState>
      </section>
      <section>
        <div className="spread"><h2>Top instructors</h2><Link to="/instructors">All instructors ↗</Link></div>
        <RequestState resource={instructors}><div className="cards">{instructors.data?.map(profile =>
          <InstructorCard key={profile.id} profile={profile} />)}</div>
          {instructors.data?.length === 0 && <p>No instructors found.</p>}</RequestState>
      </section>
    </div>
  </>
}
