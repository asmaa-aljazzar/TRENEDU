import { Link, useLocation, useSearchParams } from "react-router-dom";
import { Pagination, RequestState } from "../../components/shared/ui";
import StudentDataState from "../../components/student/StudentDataState/StudentDataState";
import { useResource } from "../../hooks/useApi";
import { readPositiveId } from "./studentCourseData";

const dueDate = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

export default function StudentAssignments() {
  const [search, setSearch] = useSearchParams();
  const { pathname } = useLocation();
  const course = readPositiveId(search, "course");
  const page = readPositiveId(search, "page") ?? 1;
  const filters = new URLSearchParams({ page, per_page: 9 });
  if (course) filters.set("course", course);
  const assignments = useResource(`/student/assignments?${filters}`);

  function setPage(next) {
    const updated = new URLSearchParams(search);
    if (next === 1) updated.delete("page");
    else updated.set("page", next);
    setSearch(updated);
  }

  return (
    <main className="container mx-auto w-[min(1180px,92%)]! py-[clamp(1.5rem,4vw,3.5rem)]" aria-labelledby="student-assignments-title">
      <div className="spread">
        <h1 id="student-assignments-title">Assignments</h1>
        {course && <Link className="button secondary" to={pathname}>View all assignments</Link>}
      </div>
      {assignments.error ? <StudentDataState error={assignments.error} retry={assignments.reload} /> : (
        <RequestState resource={assignments} loadingLabel="Loading assignments…" loadingVariant="cards">
          {assignments.data?.length > 0 && <div className="cards">
            {assignments.data.map(({ id, title, course, lesson, due_at }) => (
              <article className="panel course-card" key={id}>
                <h2>{title}</h2>
                <p>{course.title} · {lesson.title}</p>
                <p>{due_at ? <>Due <time dateTime={due_at}>{dueDate.format(new Date(due_at))}</time></> : "No due date"}</p>
                <div className="actions">
                  <Link className="button" to={`/student/courses/${course.id}/lessons/${lesson.id}/tasks/${id}`}
                    state={{ assignmentsSearch: search.toString() }}
                    aria-label={`Open assignment: ${title}`}>
                    Open assignment
                  </Link>
                </div>
              </article>
            ))}
          </div>}
          {assignments.meta && (page > assignments.meta.last_page
            ? <button type="button" className="secondary" onClick={() => setPage(assignments.meta.last_page)}>Back to last page</button>
            : <>
              {assignments.data.length === 0 && <p>{course ? "No assignments for this course." : "You don’t have any assignments yet."}</p>}
              <Pagination page={page} pageCount={assignments.meta.last_page} setPage={setPage} />
            </>)}
        </RequestState>
      )}
    </main>
  );
}
