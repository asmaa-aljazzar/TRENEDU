import { Link, useFetcher, useLoaderData, useNavigation, useRevalidator } from "react-router-dom";
import RecommendationList from "../../components/student/CourseRecommendations/RecommendationList";
import StudentSessionControls from "../../components/student/StudentSessionControls";
import "./ShowAllCourses.css";

export default function CourseRecommendations() {
  const { courses, errorCode } = useLoaderData();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const session = useFetcher();
  const loading = navigation.state !== "idle" || revalidator.state !== "idle" || session.state !== "idle";

  return (
    <main className="course-catalog" aria-busy={loading}>
      <h1>Course recommendations</h1>
      {/* Placeholder for shared learner navigation. */}
      <p><Link to="/courses">Browse all courses</Link></p>
      <StudentSessionControls session={session} loading={loading} guest={errorCode === 401}
        signedIn={Boolean(courses) || errorCode === 403} signInPrompt="Sign in to view course recommendations." />
      {/* Placeholder for shared loading and error feedback. */}
      {loading && <p role="status">Loading recommendations…</p>}
      {!loading && errorCode === 403 && <p role="alert">You don’t have access to course recommendations.</p>}
      {!loading && errorCode && ![401, 403].includes(errorCode) && (
        <div>
          <p role="alert">The course recommendations couldn’t load.</p>
          <button type="button" onClick={() => revalidator.revalidate()}>Try again</button>
        </div>
      )}
      {!loading && courses && <RecommendationList courses={courses} />}
    </main>
  );
}
