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

  return <article className={catalog ? 'panel course-card gap-0 rounded-none px-0 pt-0 pb-2 shadow-none [&>.eyebrow]:mx-[.875rem] [&>.eyebrow]:mb-[.15rem] [&>.eyebrow]:text-[var(--wine)] [&>h2]:mx-[.875rem] [&>h2]:mb-1 [&>h2]:text-2xl [&>h2]:leading-[1.2] [&>h2]:tracking-[-.025em] [&>p]:mx-[.875rem] [&>p:not(.eyebrow)]:mb-[.45rem] [&>p:not(.eyebrow)]:text-[.8125rem] [&>p:not(.eyebrow)]:text-[var(--muted)] [&>.spread]:mx-[.875rem] [&>.spread]:gap-x-[.65rem] [&>.spread]:gap-y-[.3rem] [&>.spread]:border-0 [&>.spread]:pt-1 [&>.spread]:text-[.8125rem] [&_.spread_strong]:text-[var(--wine)] [&_.spread_.button]:px-3 [&_.spread_.button]:text-[.8125rem]' : 'panel course-card'}>
    <CourseCover course={course} className={catalog ? 'mb-3! aspect-[2.63] rounded-none' : ''} />
    {catalog && !course.cover_url && <div className="mb-3 grid aspect-[2.63] place-items-center bg-[var(--sand)] text-[1.75rem] text-[var(--wine)]" aria-hidden="true">⛶</div>}
    <p className="eyebrow">{course.category?.name || level}</p>
    <Heading>{course.title}</Heading>
    <p>{courseMeta.filter(Boolean).join(' · ')}</p>
    {!catalog && <p>{course.excerpt}</p>}
    <div className="spread"><strong>{price}</strong><Link className="button secondary" to={catalogPath + '/' + course.slug}
      aria-label={catalog ? `View course: ${course.title}` : undefined}>View course <span aria-hidden="true">↗</span></Link></div>
  </article>
}
