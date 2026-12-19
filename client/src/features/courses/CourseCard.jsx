import { Link } from 'react-router-dom'

export function CourseCard({ course, heading: Heading = 'h2', catalogPath = '/courses' }) {
  const price = course.is_free ? 'Free' : new Intl.NumberFormat('en', {
    style: 'currency', currency: course.currency,
  }).format(course.price)
  return <article className="panel course-card">
    <p className="eyebrow">{course.category?.name || course.level}</p>
    <Heading>{course.title}</Heading>
    <p>{course.instructor?.name} · {course.level}</p>
    <p>{course.excerpt}</p>
    <div className="spread"><strong>{price}</strong><Link to={catalogPath + '/' + course.slug}>View course ↗</Link></div>
  </article>
}
