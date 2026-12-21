import Dropdown from "../../components/shared/Dropdown";
import LoadingState from "../../components/shared/loading/LoadingState";
import { Link, useLoaderData, useNavigation, useRevalidator, useSearchParams } from "react-router-dom";
import ProgressOverview from "../../components/student/CourseProgress/ProgressOverview";
import { StudentLoginRedirect } from "../../components/student/StudentDataState/StudentDataState";
import { learnerResourcePageClass } from "./learnerResourceStyles";

export default function CourseProgress() {
  const { courses, courseId, summary, lessons, errorCode } = useLoaderData();
  const [, setQuery] = useSearchParams();
  const { state } = useNavigation();
  const revalidator = useRevalidator();
  const loading = state !== "idle" || revalidator.state !== "idle";
  if (errorCode === 401) return <StudentLoginRedirect />;
  const unavailable = errorCode === 403 || errorCode === 404;

  return (
    <main className={learnerResourcePageClass} aria-busy={loading}>
      <h1>Course progress</h1>
      <nav className="mb-4 flex flex-wrap gap-3" aria-label="Course progress shortcuts">
        <Link className="button secondary" to="/student/my-courses">My Courses</Link>
        <Link className="button secondary" to="/student/course-recommendations">Course recommendations</Link>
      </nav>
      {/* Placeholder for shared loading, error, and empty states. */}
      {!loading && unavailable && (
        <>
          <p role="alert">{errorCode === 403 ? "You don’t have access to this course progress." : "Course not found."}</p>
          <Link className="button secondary" to="/student/course-progress">Back to enrolled courses</Link>
        </>
      )}
      {!loading && errorCode && errorCode !== 401 && !unavailable && (
        <>
          <p role="alert">The course progress couldn’t load.</p>
          <button type="button" onClick={() => revalidator.revalidate()}>Try again</button>
        </>
      )}
      {!loading && courses?.length === 0 && <p>No enrolled courses with progress available.</p>}
      {courses?.length > 0 && (
        <div className="panel max-w-[35rem] [&_label]:mb-[.35rem]">
          {/* Placeholder for the shared course selector. */}
          <Dropdown label="Course" value={courseId} disabled={loading}
            onChange={value => setQuery({ course: value })}>
            {courses.map(course => <option key={course.id} value={course.id}>{course.title}</option>)}
          </Dropdown>
        </div>
      )}
      {loading && <LoadingState label="Loading course progress…" />}
      {!loading && summary && <ProgressOverview summary={summary} lessons={lessons} />}
    </main>
  );
}
