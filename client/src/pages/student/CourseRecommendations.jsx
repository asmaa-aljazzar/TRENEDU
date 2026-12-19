import LoadingState from "../../components/shared/loading/LoadingState";
import { Link, useLoaderData, useNavigation, useRevalidator } from "react-router-dom";
import RecommendationList from "../../components/student/CourseRecommendations/RecommendationList";
import { StudentLoginRedirect } from "../../components/student/StudentDataState";
import "./ShowAllCourses.css";

export default function CourseRecommendations() {
  const { courses, errorCode } = useLoaderData();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const loading = navigation.state !== "idle" || revalidator.state !== "idle";
  if (errorCode === 401) return <StudentLoginRedirect />;

  return (
    <main className="course-catalog" aria-busy={loading}>
      <h1>Course recommendations</h1>
      {/* Placeholder for shared learner navigation. */}
      <p><Link className="button secondary" to="/student/browse">Browse all courses</Link></p>
      {/* Placeholder for shared loading and error feedback. */}
      {loading && <LoadingState label="Loading recommendations…" variant="cards" />}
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
