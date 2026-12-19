import { useEffect, useRef, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { RequestState } from '../../components/shared/ui'
import { useResource } from '../../hooks/useApi'
import { InstructorCard } from '../../features/instructors/InstructorCard'
import { CourseCard } from '../../features/courses/CourseCard'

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
    <div className="discipline-strip">Photography <span>✦</span> Filmmaking <span>✦</span> Editing</div>
    <div className="container">
      <section className="home-section">
        <div className="spread"><h2>Featured courses</h2><Link className="button secondary" to="/courses">Explore courses ↗</Link></div>
        <RequestState resource={courses} loadingVariant="cards" loadingLabel="Loading featured courses…"><div className="cards">{courses.data?.map(course =>
          <CourseCard key={course.id} course={course} heading="h3" />)}</div>
          {courses.data?.length === 0 && <p>No published courses yet.</p>}</RequestState>
      </section>
      <section className="home-section">
        <div className="spread"><h2>Meet the instructors</h2><Link className="button secondary" to="/instructors">All instructors ↗</Link></div>
        <RequestState resource={instructors} loadingVariant="cards" loadingLabel="Loading instructors…"><div className="cards">{instructors.data?.map(profile =>
          <InstructorCard key={profile.id} profile={profile} heading="h3" />)}</div>
          {instructors.data?.length === 0 && <p>No instructors found.</p>}</RequestState>
      </section>
    </div>
  </>
}
