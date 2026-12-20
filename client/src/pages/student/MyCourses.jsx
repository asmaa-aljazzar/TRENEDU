import { Link, useOutletContext } from "react-router-dom";
import { RequestState } from "../../components/shared/ui";
import StudentDataState from "../../components/student/StudentDataState";
import useStudentData from "../../features/student/useStudentData";
import { readEnrolledCourses } from "./studentCourseData";
import "./MyCourses.css";

export default function MyCourses() {
  const { profile } = useOutletContext();
  const instructor = profile.role === "instructor";
  const { data: courses, error, retry } = useStudentData(readEnrolledCourses);
  const resource = { loading: !courses && !error, error, reload: retry };

  if (error?.response?.status === 401) return <StudentDataState error={error} retry={retry} />;

  return (
    <main className="container" aria-labelledby="my-courses-title">
      <div className="spread my-courses-heading">
        <h1 id="my-courses-title">{instructor ? "My learning" : "My Courses"}</h1>
        {!instructor && <Link className="button secondary" to="/student/course-progress">Course Progress</Link>}
      </div>
      <RequestState resource={resource} loadingVariant="cards" loadingLabel="Loading your courses…">
        {courses?.length ? (
          <div className="cards">
            {courses.map((course) => (
              <article className="panel course-card my-course-card" key={course.id}>
                <h2 className="my-course-card__title" title={course.title}>{course.title}</h2>
                <Link className="button my-course-card__action" to={`/student/browse/${encodeURIComponent(course.slug)}`}
                  state={{ fromMyCourses: true }} aria-label={`Open ${course.title}`}>
                  Open course
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <div className="panel">
            <p>You haven’t enrolled in any courses yet.</p>
            <Link className="button secondary" to="/student/browse">Browse courses</Link>
          </div>
        )}
      </RequestState>
    </main>
  );
}
