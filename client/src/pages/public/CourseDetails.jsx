import LoadingState from "../../components/shared/loading/LoadingState";
import { Link, useLoaderData, useLocation, useRevalidator } from "react-router-dom";
import CourseOverview from "../../components/public/CourseDetails/CourseOverview";

export default function CourseDetails() {
  const { course, notFound, failed } = useLoaderData();
  const { state } = useLocation();
  const revalidator = useRevalidator();
  const loading = revalidator.state !== "idle";
  const catalogSearch = typeof state?.catalogSearch === "string" ? state.catalogSearch : "";
  const fromSearch = ["/courses/search", "/courses/search/"].includes(state?.catalogPath);
  const fromRecommendations = ["/student/course-recommendations", "/student/course-recommendations/"].includes(state?.catalogPath);
  let backPath = "/courses";
  let backLabel = "Back to courses";
  if (fromSearch) {
    backPath = "/courses/search";
    backLabel = "Back to search results";
  } else if (fromRecommendations) {
    backPath = "/student/course-recommendations";
    backLabel = "Back to recommendations";
  }

  return (
    <main className="mx-auto my-10 max-w-[850px] break-words px-[4%] text-[var(--ink)] [&_h1]:text-[clamp(2rem,5vw,3rem)] [&_h1]:leading-[1.15]" aria-busy={loading}>
      {/* Placeholder for shared catalog navigation. */}
      <Link className="button secondary" to={{ pathname: backPath, search: catalogSearch }}>
        {backLabel}
      </Link>
      {/* Placeholder for shared loading, error, and not-found feedback. */}
      {loading && <LoadingState label="Loading course details…" />}
      {notFound && (
        <>
          <h1>Course not found</h1>
          <p>This course is unavailable in the public catalog.</p>
        </>
      )}
      {failed && (
        <>
          <h1>Course details</h1>
          {!loading && (
            <div>
              <p role="alert">The course details couldn’t load.</p>
              <button type="button" onClick={() => revalidator.revalidate()}>Try again</button>
            </div>
          )}
        </>
      )}
      {course && (
        <>
          <CourseOverview course={course} />
          {/* Placeholder for shared navigation to enrolled course content. */}
          <p><Link className="button secondary" to="/student/my-courses">My Courses</Link></p>
        </>
      )}
    </main>
  );
}
