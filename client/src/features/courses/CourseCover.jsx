export function CourseCover({ course, className = '' }) {
  return course.cover_url && <img className={`catalog-cover mb-3.5 block aspect-video w-full rounded-[var(--control-radius)] bg-[var(--sand)] object-cover ${className}`.trim()}
    src={course.cover_url} alt="" loading="lazy" />
}
