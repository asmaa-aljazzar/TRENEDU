import LoadingState from "../../components/shared/loading/LoadingState";
import { Link, createSearchParams, useLoaderData, useNavigation, useRevalidator } from "react-router-dom";
import CourseSearchForm from "../../components/public/CourseSearchResults/CourseSearchForm";
import CourseCard from "../../components/student/ShowAllCourses/CourseCard";
import { catalogGridClass, catalogPageClass } from "../../features/courses/catalogStyles";

export default function CourseSearchResults() {
  const { term, result, invalidTerm, failed } = useLoaderData();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const loading = navigation.state !== "idle" || revalidator.state !== "idle";
  const meta = result?.meta;

  function pageLink(page) {
    return { pathname: "/courses/search", search: `?${createSearchParams({ q: term, page: String(page) })}` };
  }

  return (
    <section className={catalogPageClass} aria-busy={loading}>
      <h1>Course search results</h1>
      {/* Placeholder for shared catalog navigation. */}
      <p><Link className="button secondary" to="/courses">Browse all courses</Link></p>
      <CourseSearchForm term={term} />
      {/* Placeholder for shared loading, error, and empty states. */}
      {loading && <LoadingState label="Searching courses…" variant="cards" />}
      {!loading && !term && <p>Enter a course title or a word from its description.</p>}
      {!loading && invalidTerm && <p role="alert">Enter a search term of 100 characters or fewer.</p>}
      {!loading && failed && (
        <div>
          <p role="alert">The search results couldn’t load.</p>
          <button type="button" onClick={() => revalidator.revalidate()}>Try again</button>
        </div>
      )}
      {!loading && result && (
        <>
          <p role="status">
            {meta.total === 0
              ? `No courses found for “${term}”.`
              : `${meta.total} course${meta.total === 1 ? "" : "s"} found for “${term}”.`}
          </p>
          {meta.total > 0 && result.data.length === 0 && <p>No results on this page.</p>}
          {result.data.length > 0 && (
            <div className={catalogGridClass}>
              {result.data.map(course => <CourseCard key={course.id} course={course} />)}
            </div>
          )}
          {/* Placeholder for shared pagination. */}
          {(meta.last_page > 1 || meta.current_page > 1) && (
            <nav aria-label="Search result pages">
              {meta.current_page > 1 && (
                <Link className="button secondary" to={pageLink(Math.min(meta.current_page - 1, meta.last_page))}>Previous</Link>
              )}
              <span>Page {meta.current_page} of {meta.last_page}</span>
              {meta.current_page < meta.last_page && <Link className="button secondary" to={pageLink(meta.current_page + 1)}>Next</Link>}
            </nav>
          )}
        </>
      )}
    </section>
  );
}
