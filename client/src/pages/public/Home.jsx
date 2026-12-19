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
    <section className="hero" aria-labelledby="home-title">
      <div className="hero-copy">
        <h1 id="home-title">Don’t just consume.<br /><em>Create.</em></h1>
        <p>The creative academy for photographers, filmmakers and visual storytellers.</p>
        <div className="actions"><Link className="button" to="/courses">Explore courses</Link>
          {account && <Link className="button secondary" to={account.path}>{account.label}</Link>}</div>
      </div>
      <div className="hero-visual">
        <img src="/student-dashboard/photography.jpg" alt="" width="555" height="313" fetchPriority="high" />
      </div>
    </section>
    <div className="discipline-strip">Photography <span>✦</span> Filmmaking <span>✦</span> Editing</div>
    <div className="container">
      <section className="home-section">
        <div className="spread"><h2>Featured courses</h2><Link to="/courses">Explore courses ↗</Link></div>
        <RequestState resource={courses}><div className="cards">{courses.data?.map(course =>
          <CourseCard key={course.id} course={course} heading="h3" />)}</div>
          {courses.data?.length === 0 && <p>No published courses yet.</p>}</RequestState>
      </section>
      <section className="home-section">
        <div className="spread"><h2>Meet the instructors</h2><Link to="/instructors">All instructors ↗</Link></div>
        <RequestState resource={instructors}><div className="cards">{instructors.data?.map(profile =>
          <InstructorCard key={profile.id} profile={profile} heading="h3" />)}</div>
          {instructors.data?.length === 0 && <p>No instructors found.</p>}</RequestState>
      </section>
    </div>
  </>
}
