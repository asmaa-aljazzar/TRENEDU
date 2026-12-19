import { Link, useFetcher, useLoaderData, useNavigation, useRevalidator, useSearchParams } from "react-router-dom";
import LessonResources from "../../components/student/CourseMaterials/LessonResources";
import StudentSessionControls from "../../components/student/StudentSessionControls";

export default function CourseMaterials() {
  const { courses, courseId, lessons, lessonId, resources, errorCode } = useLoaderData();
  const [query, setQuery] = useSearchParams();
  const { state } = useNavigation();
  const revalidator = useRevalidator();
  const session = useFetcher();
  const loading = state !== "idle" || revalidator.state !== "idle" || session.state !== "idle";
  const guest = errorCode === 401;

  function selectCourse(value) {
    setQuery({ course: value });
  }

  function selectLesson(value) {
    const next = new URLSearchParams(query);
    next.set("course", courseId);
    next.set("lesson", value);
    setQuery(next);
  }

  return (
    <main className="learner-resource-page" aria-busy={loading}>
      <h1>Course materials and resources</h1>
      {/* Placeholder for shared learner navigation. */}
      <p><Link to="/courses">Browse courses</Link></p>
      <StudentSessionControls session={session} loading={loading} guest={guest}
        signedIn={Boolean(courses) || errorCode === 403 || errorCode === 404}
        signInPrompt="Sign in to view materials for your enrolled courses." />
      {/* Placeholder for shared loading, error, and empty states. */}
      {loading && <p role="status">Loading course materials…</p>}
      {!loading && (errorCode === 403 || errorCode === 404) && (
        <>
          <p role="alert">{errorCode === 403 ? "You don’t have access to these materials." : "Course or lesson not found."}</p>
          <Link to="/student/course-materials">Back to enrolled courses</Link>
        </>
      )}
      {!loading && errorCode && ![401, 403, 404].includes(errorCode) && (
        <>
          <p role="alert">The course materials couldn’t load.</p>
          <button type="button" onClick={() => revalidator.revalidate()}>Try again</button>
        </>
      )}
      {!loading && courses?.length === 0 && <p>No enrolled courses with materials available.</p>}
      {courses?.length > 0 && (
        <>
          <p><Link to={`/student/course-progress?course=${courseId}`}>View course progress</Link></p>
          {/* Placeholder for the shared course and lesson selectors. */}
          <div className="panel learner-resource-filters">
            <label htmlFor="materials-course">Course</label>{" "}
            <select id="materials-course" value={courseId} disabled={loading}
              onChange={event => selectCourse(event.target.value)}>
              {courses.map(course => <option key={course.id} value={course.id}>{course.title}</option>)}
            </select>
          </div>
          {lessons?.length > 0 && (
            <div className="panel learner-resource-filters">
              <label htmlFor="materials-lesson">Lesson</label>{" "}
              <select id="materials-lesson" value={lessonId} disabled={loading}
                onChange={event => selectLesson(event.target.value)}>
                {lessons.map(lesson => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}
              </select>
            </div>
          )}
          {!loading && lessons?.length === 0 && <p>No lessons available for this course.</p>}
          {!loading && lessonId && <LessonResources resources={resources} />}
        </>
      )}
    </main>
  );
}
