import { Link } from 'react-router-dom'
import { courseLevels } from './coursePresentation'
import { CourseCover } from './CourseCover'

export function CourseCard({ course, heading: Heading = 'h2', catalogPath = '/courses' }) {
  const price = course.is_free ? 'Free' : new Intl.NumberFormat('en', {
    style: 'currency', currency: course.currency,
  }).format(course.price)
  const level = courseLevels[course.level] ?? course.level
  return <article className="panel course-card">
    <CourseCover course={course} />
    <p className="eyebrow">{course.category?.name || level}</p>
    <Heading>{course.title}</Heading>
    <p>{course.instructor?.name} · {level}</p>
    <p>{course.excerpt}</p>
    <div className="spread"><strong>{price}</strong><Link to={catalogPath + '/' + course.slug}>View course ↗</Link></div>
  </article>
}
