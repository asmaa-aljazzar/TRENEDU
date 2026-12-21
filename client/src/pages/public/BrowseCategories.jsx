import PagedRecords from "../../components/shared/PagedRecords";
import LoadingState from "../../components/shared/loading/LoadingState";
import { Link, useLoaderData, useRevalidator } from "react-router-dom";
import CategoryList from "../../components/public/BrowseCategories/CategoryList";

export default function BrowseCategories() {
  const { categories, failed } = useLoaderData();
  const { state, revalidate } = useRevalidator();
  const loading = state !== "idle";

  return (
    <section className="mx-auto my-10 max-w-[1120px] px-[4%] text-[var(--ink)]" aria-busy={loading}>
      <h1>Browse categories</h1>
      {/* Placeholder for shared catalog navigation. */}
      <Link className="button secondary" to="/courses">Browse all courses</Link>
      {/* Placeholder for shared status feedback and retry button. */}
      {loading && <LoadingState label="Loading categories…" variant="cards" />}
      {failed && !loading && (
        <div>
          <p role="alert">The categories couldn’t load.</p>
          <button type="button" onClick={() => revalidate()}>Try again</button>
        </div>
      )}
      {!loading && categories?.length === 0 && <p>No categories with published courses yet.</p>}
      {!loading && categories?.length > 0 && <PagedRecords items={categories}>{rows => <CategoryList categories={rows} />}</PagedRecords>}
    </section>
  );
}
