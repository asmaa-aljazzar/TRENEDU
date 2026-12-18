export default function CourseCard({ course }) {
  return (
    <article className="course-card">
      <header>
        <span>{course.category?.name || "General"}</span>
        <strong>{course.is_free ? "Free" : `${course.price} ${course.currency}`}</strong>
      </header>
      <h2>{course.title}</h2>
      {course.instructor && <small>By {course.instructor.name}</small>}
      <p>{course.excerpt}</p>
      <footer>{course.level?.replaceAll("_", " ")} · {course.language?.toUpperCase()}</footer>
    </article>
  );
}
