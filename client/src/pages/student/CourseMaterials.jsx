import { Link, useFetcher, useLoaderData, useNavigation, useRevalidator, useSearchParams } from "react-router-dom";
import LessonResources from "../../components/student/CourseMaterials/LessonResources";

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
    <main aria-busy={loading}>
      <h1>Course materials and resources</h1>
      {/* Placeholder for shared learner navigation. */}
      <p><Link to="/courses">Browse courses</Link></p>
      {/* Placeholder for the shared sign-in form and session controls. */}
      {guest && (
        <session.Form method="post">
          <p>Sign in to view materials for your enrolled courses.</p>
          <p><label>Email <input name="email" type="email" autoComplete="username" required /></label></p>
          <p><label>Password <input name="password" type="password" autoComplete="current-password" required /></label></p>
          <button disabled={loading}>Sign in</button>
        </session.Form>
      )}
      {(courses || errorCode === 403 || errorCode === 404) && (
        <session.Form method="post">
          <input type="hidden" name="intent" value="logout" />
          <button disabled={loading}>Sign out</button>
        </session.Form>
      )}
      {!loading && session.data?.message && <p role="alert">{session.data.message}</p>}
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
          {/* Placeholder for the shared course and lesson selectors. */}
          <p>
            <label htmlFor="materials-course">Course</label>{" "}
            <select id="materials-course" value={courseId} disabled={loading}
              onChange={event => selectCourse(event.target.value)}>
              {courses.map(course => <option key={course.id} value={course.id}>{course.title}</option>)}
            </select>
          </p>
          {lessons?.length > 0 && (
            <p>
              <label htmlFor="materials-lesson">Lesson</label>{" "}
              <select id="materials-lesson" value={lessonId} disabled={loading}
                onChange={event => selectLesson(event.target.value)}>
                {lessons.map(lesson => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}
              </select>
            </p>
          )}
          {!loading && lessons?.length === 0 && <p>No lessons available for this course.</p>}
          {!loading && lessonId && <LessonResources resources={resources} />}
        </>
      )}
    </main>
  );
}
