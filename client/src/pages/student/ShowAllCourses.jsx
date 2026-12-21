import LoadingState from "../../components/shared/loading/LoadingState";
import { Link, useLoaderData, useNavigation, useRevalidator, useSearchParams } from "react-router-dom";
import CourseCard from "../../components/student/ShowAllCourses/CourseCard";
import CourseSearchForm from "../../components/public/CourseSearchResults/CourseSearchForm";
import { courseFilters } from "./loadBrowseCourses";
import { catalogGridClass, catalogPageClass } from "../../features/courses/catalogStyles";

const filterLabels = { pricing: "Filter by price", level: "Filter by level", sort: "Sort by" };

export default function ShowAllCourses() {
  const { filters, result, failed } = useLoaderData();
  const [query, setQuery] = useSearchParams();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const loading = navigation.state !== "idle" || revalidator.state !== "idle";

  function updateQuery(key, value) {
    const next = new URLSearchParams(query);
    if (key !== "page") next.delete("page");
    if (value) next.set(key, value);
    else next.delete(key);
    setQuery(next);
  }

  const meta = result?.meta;
  return (
    <main className={catalogPageClass} aria-busy={loading}>
      <header>
        <div>
          <h1>Browse courses</h1>
          {/* Placeholder for shared catalog navigation. */}
          <Link className="button secondary" to="/categories">Browse categories</Link>
          {filters.category_id && (
            <> · <button type="button" disabled={loading} onClick={() => updateQuery("category_id", "")}>
              Clear category filter
            </button></>
          )}
        </div>
      </header>
      <CourseSearchForm />
      {/* Placeholder for shared filter controls. */}
      <div className="my-5 flex flex-wrap gap-x-5 gap-y-3 [&>div]:grid [&>div]:gap-1">
        {Object.entries(courseFilters).map(([key, options]) => (
          <div key={key}>
            <Dropdown label={filterLabels[key]} value={filters[key]} disabled={loading}
              onChange={value => updateQuery(key, value)}>
              {Object.entries(options).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </Dropdown>
          </div>
        ))}
      </div>
      {/* Placeholder for shared loading, error, and empty states. */}
      {loading && <LoadingState label="Loading courses…" variant="cards" />}
      {failed && !loading && (
        <div>
          <p role="alert">We couldn’t load the courses.</p>
          <button type="button" onClick={() => revalidator.revalidate()}>Try again</button>
        </div>
      )}
      {!loading && result && (
        <>
          <p role="status">
            {meta.total === 0 ? "No courses found." : `${meta.total} course${meta.total === 1 ? "" : "s"} found`}
          </p>
          {meta.total > 0 && result.data.length === 0 && <p>No courses on this page.</p>}
          {result.data.length > 0 && (
            <div className={catalogGridClass}>
              {result.data.map(course => <CourseCard key={course.id} course={course} />)}
            </div>
          )}
          {/* Placeholder for shared pagination. */}
          {(meta.last_page > 1 || meta.current_page > 1) && (
            <nav aria-label="Course pages">
              <button type="button" disabled={loading || meta.current_page <= 1}
                onClick={() => updateQuery("page", Math.min(meta.current_page - 1, meta.last_page))}>Previous</button>
              <span>Page {meta.current_page} of {meta.last_page}</span>
              <button type="button" disabled={loading || meta.current_page >= meta.last_page}
                onClick={() => updateQuery("page", meta.current_page + 1)}>Next</button>
            </nav>
          )}
        </>
      )}
    </main>
  );
}
import Dropdown from "../../components/shared/Dropdown";
