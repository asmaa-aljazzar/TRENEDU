import { Link, useLocation } from "react-router-dom";
import { CourseCover } from "../../../features/courses/CourseCover";

export default function CourseCard({ course, catalogPath = "/courses" }) {
  const { pathname, search } = useLocation();

  return (
    <article className="course-card">
      <CourseCover course={course} />
      <header>
        <span>{course.category?.name || "General"}</span>
        <strong>{course.is_free ? "Free" : `${course.price} ${course.currency}`}</strong>
      </header>
      <h2>
        <Link className="button secondary" to={`${catalogPath}/${encodeURIComponent(course.slug)}`}
          state={{ catalogPath: pathname, catalogSearch: search }}>
          {course.title}
        </Link>
      </h2>
      {course.instructor && <small>By {course.instructor.name}</small>}
      <p>{course.excerpt}</p>
      <footer>{[course.level?.replaceAll("_", " "), course.language?.toUpperCase()].filter(Boolean).join(" · ")}</footer>
    </article>
  );
}
