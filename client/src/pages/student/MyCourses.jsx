import { Link, useOutletContext } from "react-router-dom";
import { RequestState } from "../../components/shared/ui";
import StudentDataState from "../../components/student/StudentDataState";
import { CourseCover } from "../../features/courses/CourseCover";
import useStudentData from "../../features/student/useStudentData";
import { readActiveEnrollments } from "./studentCourseData";
import "./MyCourses.css";

function EnrolledCourseCard({ course, progress }) {
  const total = progress?.total_lessons ?? 0;
  const completed = progress?.completed_lessons ?? 0;
  const percent = total ? Math.floor(100 * completed / total) : 0;
  const status = percent === 100 ? "Completed" : completed > 0 ? "In progress" : "Not started";
  const action = percent === 100 ? "Revisit course" : completed > 0 ? "Continue course" : "Open course";

  return (
    <article className="my-course-card">
      <div className="my-course-card__cover">
        {course.cover_url ? <CourseCover course={course} /> : <span aria-hidden="true">⛶</span>}
      </div>
      <div className="my-course-card__body">
        {course.category_name && <p className="my-course-card__category">{course.category_name}</p>}
        <h2>{course.title}</h2>
        {progress && (
          <div className="my-course-card__progress">
            {total > 0 ? (
              <>
                <div className="my-course-card__progress-label">
                  <span className="my-course-card__status" data-complete={percent === 100}>{status}</span>
                  <strong aria-hidden="true">{percent}%</strong>
                </div>
                <progress value={completed} max={total} aria-label={`Progress in ${course.title}`} />
                <p>{completed} of {total} {total === 1 ? "lesson" : "lessons"} completed</p>
              </>
            ) : <p>No lessons available yet</p>}
          </div>
        )}
        <Link className="button my-course-card__action" to={`/student/browse/${encodeURIComponent(course.slug)}`}
          state={{ fromMyCourses: true }} aria-label={`${action} – ${course.title}`}>
          {action}<span aria-hidden="true">→</span>
        </Link>
        {percent === 100 && <Link className="button secondary" to={`/student/courses/${course.id}/certificate`}>
          View certificate
        </Link>}
      </div>
    </article>
  );
}

export default function MyCourses() {
  const { profile } = useOutletContext();
  const instructor = profile.role === "instructor";
  const { data: enrollments, error, retry } = useStudentData(readActiveEnrollments);
  const resource = { loading: !enrollments && !error, error, reload: retry };

  if (error?.response?.status === 401) return <StudentDataState error={error} retry={retry} />;

  return (
    <main className="container my-courses" aria-labelledby="my-courses-title">
      <header className="my-courses-heading">
        <div>
          <h1 id="my-courses-title">{instructor ? "My learning" : "My Courses"}</h1>
          {!!enrollments?.length && (
            <p>{enrollments.length} {enrollments.length === 1 ? "course" : "courses"} in your library</p>
          )}
        </div>
        {!instructor && <Link className="button secondary" to="/student/course-progress">Course Progress</Link>}
      </header>
      <RequestState resource={resource} loadingVariant="cards" loadingLabel="Loading your courses…">
        {enrollments?.length ? (
          <div className="my-courses-grid">
            {enrollments.map(({ id, course, progress }) => (
              <EnrolledCourseCard key={id} course={course} progress={progress} />
            ))}
          </div>
        ) : (
          <div className="panel my-courses-empty">
            <h2>Your library is empty</h2>
            <p>Enroll in a course to start learning.</p>
            <Link className="button" to="/student/browse">Browse courses <span aria-hidden="true">→</span></Link>
          </div>
        )}
      </RequestState>
    </main>
  );
}
