import { Link, useFetcher, useLoaderData, useNavigation, useRevalidator, useSearchParams } from "react-router-dom";
import ProgressOverview from "../../components/student/CourseProgress/ProgressOverview";
import StudentSessionControls from "../../components/student/StudentSessionControls";

export default function CourseProgress() {
  const { courses, courseId, summary, lessons, errorCode } = useLoaderData();
  const [, setQuery] = useSearchParams();
  const { state } = useNavigation();
  const revalidator = useRevalidator();
  const session = useFetcher();
  const loading = state !== "idle" || revalidator.state !== "idle" || session.state !== "idle";
  const unavailable = errorCode === 403 || errorCode === 404;

  return (
    <main className="learner-resource-page" aria-busy={loading}>
      <h1>Course progress</h1>
      {/* Placeholder for shared learner navigation. */}
      <p><Link to={courseId ? `/student/course-materials?course=${courseId}` : "/student/course-materials"}>
        Course materials
      </Link></p>
      <p><Link to="/student/course-recommendations">Course recommendations</Link></p>
      <StudentSessionControls session={session} loading={loading} guest={errorCode === 401}
        signedIn={Boolean(courses) || unavailable} signInPrompt="Sign in to view your course progress." />
      {/* Placeholder for shared loading, error, and empty states. */}
      {loading && <p role="status">Loading course progress…</p>}
      {!loading && unavailable && (
        <>
          <p role="alert">{errorCode === 403 ? "You don’t have access to this course progress." : "Course not found."}</p>
          <Link to="/student/course-progress">Back to enrolled courses</Link>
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
        <div className="panel learner-resource-filters">
          {/* Placeholder for the shared course selector. */}
          <label htmlFor="progress-course">Course</label>{" "}
          <select id="progress-course" value={courseId} disabled={loading}
            onChange={event => setQuery({ course: event.target.value })}>
            {courses.map(course => <option key={course.id} value={course.id}>{course.title}</option>)}
          </select>
        </div>
      )}
      {!loading && summary && <ProgressOverview courseId={courseId} summary={summary} lessons={lessons} />}
    </main>
  );
}
