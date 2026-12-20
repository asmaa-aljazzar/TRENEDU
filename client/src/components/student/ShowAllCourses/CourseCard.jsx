import { Link, useLocation } from "react-router-dom";
import { CourseCover } from "../../../features/courses/CourseCover";

export default function CourseCard({ course, catalogPath = "/courses" }) {
  const { pathname, search } = useLocation();

  return (
    <article className="course-card rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-[22px] break-words shadow-[var(--panel-shadow)]">
      <CourseCover course={course} />
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] bg-[var(--selected)] p-[14px] text-[.9rem] [&_strong]:tracking-[.06em] [&_strong]:text-[var(--wine)]">
        <span>{course.category?.name || "General"}</span>
        <strong>{course.is_free ? "Free" : `${course.price} ${course.currency}`}</strong>
      </header>
      <h2 className="mt-[18px] mb-1 leading-[1.25]">
        <Link className="button secondary" to={`${catalogPath}/${encodeURIComponent(course.slug)}`}
          state={{ catalogPath: pathname, catalogSearch: search }}>
          {course.title}
        </Link>
      </h2>
      {course.instructor && <small className="text-[var(--muted)]">By {course.instructor.name}</small>}
      <p>{course.excerpt}</p>
      <footer className="mt-auto border-t border-[var(--line)] pt-[14px] capitalize">{[course.level?.replaceAll("_", " "), course.language?.toUpperCase()].filter(Boolean).join(" · ")}</footer>
    </article>
  );
}
