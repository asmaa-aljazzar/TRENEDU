import Dropdown from "../../components/shared/Dropdown";
import LoadingState from "../../components/shared/loading/LoadingState";
import { Link, useLoaderData, useNavigation, useRevalidator, useSearchParams } from "react-router-dom";
import EnrollmentTable from "../../components/instructor/EnrolledStudents/EnrollmentTable";

export default function EnrolledStudents() {
  const { courses, roster, courseId, status, errorCode } = useLoaderData();
  const [query, setQuery] = useSearchParams();
  const { state } = useNavigation();
  const revalidator = useRevalidator();
  const loading = state !== "idle" || revalidator.state !== "idle";

  function changeQuery(changes) {
    const next = new URLSearchParams(query);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setQuery(next);
  }

  return (
    <section className="mx-auto max-w-[1100px]" aria-labelledby="enrolled-students-title" aria-busy={loading}>
      <h1 id="enrolled-students-title">Enrolled students</h1>
      {courseId && <Link className="button secondary" to={`/instructor/analytics?course=${courseId}`}>View selected course analytics</Link>}
      {loading && <LoadingState label="Loading enrollments…" variant="table" />}
      {errorCode === 401 && <p>Sign in with your instructor account to view enrollments.</p>}
      {errorCode === 403 && <p role="alert">You don’t have access to this roster.</p>}
      {errorCode === 404 && <p role="alert">The selected course could not be found.</p>}
      {(errorCode === 403 || errorCode === 404) && <Link className="button secondary" to="/instructor/enrolled-students">Reset course selection</Link>}
      {errorCode && ![401, 403, 404].includes(errorCode) && (
        <div>
          <p role="alert">The enrollments couldn’t load.</p>
          <button disabled={loading} onClick={() => revalidator.revalidate()}>Try again</button>
        </div>
      )}
      {courses && (
        <>
          <div className="my-4 flex flex-wrap items-center gap-3 [&_button]:max-w-full [&_select]:max-w-full">
            <div className="grid min-w-0 gap-1">
              <Dropdown label="Course" value={courseId ?? ""} disabled={loading || !courses.data.length}
                onChange={value => changeQuery({ course: value, page: null })}>
                {!courses.data.some(course => course.id === courseId) &&
                  <option value={courseId ?? ""}>{courseId ? `Course #${courseId}` : "No courses on this page"}</option>}
                {courses.data.map(course => <option value={course.id} key={course.id}>{course.title}</option>)}
              </Dropdown>
            </div>
            {roster && (
              <div className="grid min-w-0 gap-1">
                <Dropdown label="Enrollment status" value={status} disabled={loading}
                  onChange={value => changeQuery({ status: value, page: null })}>
                  <option value="">All statuses</option>
                  <option value="active">Active</option>
                  <option value="completed">Completed</option>
                  <option value="revoked">Revoked</option>
                </Dropdown>
              </div>
            )}
          </div>
          {(courses.meta.last_page > 1 || courses.meta.current_page > 1) && (
            <nav className="my-4 flex flex-wrap items-center gap-3" aria-label="Course pages">
              <button disabled={loading || courses.meta.current_page <= 1}
                onClick={() => changeQuery({ coursePage: courses.meta.current_page - 1, course: null, page: null })}>
                Previous courses
              </button>
              <button disabled={loading || courses.meta.current_page >= courses.meta.last_page}
                onClick={() => changeQuery({ coursePage: courses.meta.current_page + 1, course: null, page: null })}>
                More courses
              </button>
            </nav>
          )}
          {!loading && !roster && <p>No courses available on this page.</p>}
        </>
      )}
      {!loading && roster && (
        <>
          <p>{roster.meta.total} enrollment{roster.meta.total === 1 ? "" : "s"}</p>
          <EnrollmentTable enrollments={roster.data} />
          {(roster.meta.last_page > 1 || roster.meta.current_page > 1) && (
            <nav className="my-4 flex flex-wrap items-center gap-3" aria-label="Enrollment pages">
              <button disabled={loading || roster.meta.current_page <= 1}
                onClick={() => changeQuery({ page: roster.meta.current_page - 1 })}>Previous</button>
              <span>Page {roster.meta.current_page} of {roster.meta.last_page}</span>
              <button disabled={loading || roster.meta.current_page >= roster.meta.last_page}
                onClick={() => changeQuery({ page: roster.meta.current_page + 1 })}>Next</button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
