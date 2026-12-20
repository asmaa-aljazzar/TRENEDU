import { useEffect, useRef, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { RequestState } from '../../components/shared/ui'
import { useResource } from '../../hooks/useApi'
import { InstructorCard } from '../../features/instructors/InstructorCard'
import './Home.css'

const courseArtwork = new Map([
  ['photography', '/student-dashboard/photography.jpg'],
  ['filmmaking', '/student-dashboard/filmmaking.jpg'],
  ['editing', '/student-dashboard/editing.jpg'],
  ['video-editing', '/student-dashboard/editing.jpg'],
  ['storytelling', '/landing/storytelling.jpg'],
  ['content-creation', '/landing/content-creation.jpg'],
])

const disciplines = [
  { slug: 'photography', title: 'Photography', description: 'Train your eye for light and composition.' },
  { slug: 'filmmaking', title: 'Filmmaking', description: 'Turn an idea into a scene.' },
  { slug: 'editing', title: 'Editing', description: 'Shape rhythm and meaning in the cut.' },
  { slug: 'storytelling', title: 'Storytelling', description: 'Build a story worth following.' },
  { slug: 'content-creation', title: 'Content creation', description: 'Create work that connects with an audience.' },
]

const disciplineCopies = 8

function disciplinePath(title) {
  return '/courses?' + new URLSearchParams({ search: title })
}

function DisciplineStrip() {
  const [paused, setPaused] = useState(false)

  return <nav className="discipline-strip" aria-label="Creative disciplines">
    <div className="discipline-strip__viewport">
      <div className="discipline-strip__track" data-paused={paused} style={{ '--discipline-copies': disciplineCopies }}>
        {Array.from({ length: disciplineCopies }, (_, index) => <ul className="discipline-strip__list" role="list" key={index}
          aria-hidden={index > 0 || undefined}>
          {disciplines.map(({ slug, title }) => <li key={slug}>
            <Link to={disciplinePath(title)} tabIndex={index > 0 ? -1 : undefined}>{title}</Link>
            <span aria-hidden="true">/</span>
          </li>)}
        </ul>)}
      </div>
    </div>
    <button className="discipline-strip__toggle" type="button" onClick={() => setPaused(value => !value)}
      aria-label={paused ? 'Resume discipline animation' : 'Pause discipline animation'}>
      <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span>
    </button>
  </nav>
}

function FeaturedCourse({ course }) {
  const artwork = course.cover_url || courseArtwork.get(course.category?.slug)

  return <article className="featured-course">
    <Link className="featured-course__link" to={'/courses/' + course.slug}>
      <span className="featured-course__artwork" aria-hidden="true">
        {artwork ? <img src={artwork} alt="" loading="lazy" /> : '⛶'}
      </span>
      <div className="featured-course__copy">
        <h3>{course.title}</h3>
        {course.instructor?.name && <p>{course.instructor.name}</p>}
        <span className="featured-course__arrow" aria-hidden="true">↗</span>
      </div>
    </Link>
  </article>
}

function HeroVideo() {
  const videoRef = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    function applyMotionPreference() {
      if (motion.matches) video.pause()
      else video.play().catch(() => {})
    }
    applyMotionPreference()
    motion.addEventListener('change', applyMotionPreference)
    return () => motion.removeEventListener('change', applyMotionPreference)
  }, [])

  function togglePlayback() {
    const video = videoRef.current
    if (video.paused) video.play().catch(() => {})
    else video.pause()
  }

  return <>
    <video ref={videoRef} className="hero-video" src="/trenedu-ivory-hero.mp4"
      poster="/trenedu-ivory-hero-poster.png" muted loop playsInline preload="metadata" aria-hidden="true"
      onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => setFailed(true)} />
    {!failed && <button className="secondary hero-video-toggle" type="button" onClick={togglePlayback}
      aria-label={playing ? 'Pause background video' : 'Play background video'}>
      <span aria-hidden="true">{playing ? 'Ⅱ' : '▶'}</span>
    </button>}
  </>
}

export function Home() {
  const account = useOutletContext()
  const courses = useResource('/courses?per_page=3')
  const instructors = useResource('/instructors?per_page=3')
  return <>
    <section className="hero" aria-labelledby="home-title">
      <HeroVideo />
      <div className="hero-copy">
        <h1 id="home-title">Don’t just consume.<br /><em>Create.</em></h1>
        <p>The creative academy for photographers, filmmakers and visual storytellers.</p>
        <div className="actions"><Link className="button" to="/courses">Explore courses</Link>
          {account && <Link className="button secondary" to={account.path}>{account.label}</Link>}</div>
      </div>
    </section>
    <DisciplineStrip />
    <div className="home-content">
      <section className="home-section" aria-labelledby="featured-courses-title">
        <div className="spread home-section__heading">
          <h2 id="featured-courses-title">Featured courses</h2>
          <Link to="/courses">All courses <span aria-hidden="true">↗</span></Link>
        </div>
        <RequestState resource={courses} loadingVariant="cards" loadingLabel="Loading featured courses…"><div className="cards">{courses.data?.map(course =>
          <FeaturedCourse key={course.id} course={course} />)}</div>
          {courses.data?.length === 0 && <p>No published courses yet.</p>}</RequestState>
      </section>
      <section className="home-section" aria-labelledby="home-disciplines-title">
        <div className="spread home-section__heading">
          <h2 id="home-disciplines-title">Find your focus</h2>
          <Link to="/categories">Browse categories <span aria-hidden="true">↗</span></Link>
        </div>
        <div className="home-disciplines">
          {disciplines.map(({ slug, title, description }) => <Link className="home-discipline" key={slug} to={disciplinePath(title)}>
            <img src={courseArtwork.get(slug)} alt="" loading="lazy" />
            <div className="home-discipline__copy">
              <h3>{title}</h3>
              <p>{description}</p>
            </div>
            <span className="home-discipline__arrow" aria-hidden="true">↗</span>
          </Link>)}
        </div>
      </section>
      <section className="home-section" aria-labelledby="home-instructors-title">
        <div className="spread home-section__heading">
          <h2 id="home-instructors-title">Meet the instructors</h2>
          <Link to="/instructors">All instructors <span aria-hidden="true">↗</span></Link>
        </div>
        <RequestState resource={instructors} loadingVariant="cards" loadingLabel="Loading instructors…"><div className="cards">{instructors.data?.map(profile =>
          <InstructorCard key={profile.id} profile={profile} heading="h3" />)}</div>
          {instructors.data?.length === 0 && <p>No instructors found.</p>}</RequestState>
      </section>
    </div>
    <section className="home-cta" aria-labelledby="home-cta-title">
      <img src="/landing/desert.jpg" alt="" loading="lazy" />
      <div className="home-cta__content">
        <h2 id="home-cta-title">The world is your frame.<br />Make it yours.</h2>
        <Link className="button" to="/courses">Find your next course <span aria-hidden="true">↗</span></Link>
      </div>
    </section>
  </>
}
