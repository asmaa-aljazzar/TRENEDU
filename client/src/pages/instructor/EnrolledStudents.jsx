import { Link, useLoaderData, useNavigation, useRevalidator, useSearchParams } from "react-router-dom";
import EnrollmentTable from "../../components/instructor/EnrolledStudents/EnrollmentTable";
import "./EnrolledStudents.css";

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
    <section className="enrolled-students" aria-busy={loading}>
      <h1>Enrolled students</h1>
      {/* Placeholder for shared instructor navigation and feedback. */}
      <Link to="/instructor/course-performance">
        {errorCode === 401 ? "Sign in on Course Performance Reports" : "Course performance reports"}
      </Link>
      {loading && <p role="status">Loading enrollments…</p>}
      {errorCode === 401 && <p>Sign in with your instructor account to view enrollments.</p>}
      {errorCode === 403 && <p role="alert">You don’t have access to this roster.</p>}
      {errorCode === 404 && <p role="alert">The selected course could not be found.</p>}
      {(errorCode === 403 || errorCode === 404) && <Link to="/instructor/enrolled-students">Reset course selection</Link>}
      {errorCode && ![401, 403, 404].includes(errorCode) && (
        <div>
          <p role="alert">The enrollments couldn’t load.</p>
          <button disabled={loading} onClick={() => revalidator.revalidate()}>Try again</button>
        </div>
      )}
      {courses && (
        <>
          {/* Placeholder for shared filters and pagination. */}
          <div className="enrollment-controls">
            <div className="enrollment-filter">
              <label htmlFor="enrollment-course">Course</label>
              <select id="enrollment-course" value={courseId ?? ""} disabled={loading || !courses.data.length}
                onChange={event => changeQuery({ course: event.target.value, page: null })}>
                {!courses.data.some(course => course.id === courseId) &&
                  <option value={courseId ?? ""}>{courseId ? `Course #${courseId}` : "No courses on this page"}</option>}
                {courses.data.map(course => <option value={course.id} key={course.id}>{course.title}</option>)}
              </select>
            </div>
            {roster && (
              <div className="enrollment-filter">
                <label htmlFor="enrollment-status">Enrollment status</label>
                <select id="enrollment-status" value={status} disabled={loading}
                  onChange={event => changeQuery({ status: event.target.value, page: null })}>
                  <option value="">All statuses</option>
                  <option value="active">Active</option>
                  <option value="completed">Completed</option>
                  <option value="revoked">Revoked</option>
                </select>
              </div>
            )}
          </div>
          {(courses.meta.last_page > 1 || courses.meta.current_page > 1) && (
            <nav aria-label="Course pages">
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
          {!roster && <p>No courses available on this page.</p>}
        </>
      )}
      {roster && (
        <>
          <p>{roster.meta.total} enrollment{roster.meta.total === 1 ? "" : "s"}</p>
          <EnrollmentTable enrollments={roster.data} />
          {(roster.meta.last_page > 1 || roster.meta.current_page > 1) && (
            <nav aria-label="Enrollment pages">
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
