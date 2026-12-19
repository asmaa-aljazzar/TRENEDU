import { Link, useLoaderData, useRevalidator } from "react-router-dom";
import CategoryList from "../../components/public/BrowseCategories/CategoryList";
import "./BrowseCategories.css";

export default function BrowseCategories() {
  const { categories, failed } = useLoaderData();
  const { state, revalidate } = useRevalidator();
  const loading = state !== "idle";

  return (
    <section className="browse-categories" aria-busy={loading}>
      <h1>Browse categories</h1>
      {/* Placeholder for shared catalog navigation. */}
      <Link to="/courses">Browse all courses</Link>
      {/* Placeholder for shared status feedback and retry button. */}
      {loading && <p role="status">Loading categories…</p>}
      {failed && !loading && (
        <div>
          <p role="alert">The categories couldn’t load.</p>
          <button type="button" onClick={() => revalidate()}>Try again</button>
        </div>
      )}
      {categories?.length === 0 && <p>No categories with published courses yet.</p>}
      {categories?.length > 0 && <CategoryList categories={categories} />}
    </section>
  );
}
