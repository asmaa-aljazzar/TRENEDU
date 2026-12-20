import LoadingState from "../../components/shared/loading/LoadingState";
import { Link, useLoaderData, useNavigation, useRevalidator } from "react-router-dom";
import RecommendationList from "../../components/student/CourseRecommendations/RecommendationList";
import { StudentLoginRedirect } from "../../components/student/StudentDataState";
import "../public/CatalogEntry.css";

export default function CourseRecommendations() {
  const { courses, errorCode } = useLoaderData();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const loading = navigation.state !== "idle" || revalidator.state !== "idle";
  if (errorCode === 401) return <StudentLoginRedirect />;

  return (
    <main className="container catalog-entry" aria-busy={loading}>
      <header className="catalog-entry__heading catalog-entry__results-heading">
        <div>
          <p className="eyebrow">For you</p>
          <h1>Course recommendations</h1>
          <p className="catalog-entry__intro">Find courses related to what you’ve been learning.</p>
        </div>
        <Link className="button secondary" to="/student/browse">Browse all courses</Link>
      </header>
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
