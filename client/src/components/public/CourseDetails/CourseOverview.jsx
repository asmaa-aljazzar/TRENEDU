export default function CourseOverview({ course }) {
  const introId = course.intro_youtube_id;
  return (
    <>
      {/* Placeholder for the shared course header and metadata. */}
      <header>
        <h1>{course.title}</h1>
        <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-3 rounded-lg bg-[var(--paper)] p-4 [&_dt]:font-semibold [&_dd]:m-0">
          <div><dt>Price</dt><dd>{course.is_free ? "Free" : `${course.price} ${course.currency}`}</dd></div>
          {course.category && <div><dt>Category</dt><dd>{course.category.name}</dd></div>}
          {course.instructor && <div><dt>Instructor</dt><dd>{course.instructor.name}</dd></div>}
          {course.level && <div><dt>Level</dt><dd>{course.level.replaceAll("_", " ")}</dd></div>}
          {course.language && <div><dt>Language</dt><dd>{course.language.toUpperCase()}</dd></div>}
        </dl>
      </header>
      <section>
        <h2>About this course</h2>
        <p className="whitespace-pre-line">{course.description || "No description available."}</p>
      </section>
      {/* Placeholder for the shared video component. */}
      {introId && /^[A-Za-z0-9_-]{11}$/.test(introId) && (
        <p><a className="button secondary" href={`https://www.youtube.com/watch?v=${introId}`}>Watch the course introduction on YouTube</a></p>
      )}
    </>
  );
}
