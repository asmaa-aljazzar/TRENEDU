import { Link } from 'react-router-dom'
import { courseLevels } from './coursePresentation'
import { CourseCover } from './CourseCover'

export function CourseCard({ course, heading: Heading = 'h2', catalogPath = '/courses', catalog = false }) {
  const price = course.is_free ? 'Free' : new Intl.NumberFormat('en', {
    style: 'currency', currency: course.currency,
  }).format(course.price)
  const level = courseLevels[course.level] ?? course.level
  const lessonCount = course.lessons_count
  const courseMeta = [course.instructor?.name, level]
  if (catalog && Number.isInteger(lessonCount)) {
    courseMeta.push(`${lessonCount} ${lessonCount === 1 ? 'lesson' : 'lessons'}`)
  }

  return <article className={catalog ? 'panel course-card catalog-entry__card' : 'panel course-card'}>
    <CourseCover course={course} />
    {catalog && !course.cover_url && <div className="catalog-entry__cover-placeholder" aria-hidden="true">⛶</div>}
    <p className="eyebrow">{course.category?.name || level}</p>
    <Heading>{course.title}</Heading>
    <p>{courseMeta.filter(Boolean).join(' · ')}</p>
    {!catalog && <p>{course.excerpt}</p>}
    <div className="spread"><strong>{price}</strong><Link className="button secondary" to={catalogPath + '/' + course.slug}
      aria-label={catalog ? `View course: ${course.title}` : undefined}>View course <span aria-hidden="true">↗</span></Link></div>
  </article>
}
