import './CourseCover.css'

export function CourseCover({ course, className = '' }) {
  return course.cover_url && <img className={`catalog-cover ${className}`.trim()}
    src={course.cover_url} alt="" loading="lazy" />
}
