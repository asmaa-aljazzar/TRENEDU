import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../../api";
import CourseCard from "../../components/student/ShowAllCourses/CourseCard";
import "./ShowAllCourses.css";

export default function ShowAllCourses() {
  const [query] = useSearchParams();
  const categoryId = query.get("category_id") || "";
  return <CourseCatalog key={categoryId} categoryId={categoryId} />;
}

function CourseCatalog({ categoryId }) {
  const [page, setPage] = useState(1);
  const [pricing, setPricing] = useState("");
  const [result, setResult] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (failed) return;
    const controller = new AbortController();
    const { signal } = controller;
    api.get("/courses", {
      params: { page, pricing: pricing || undefined, per_page: 9, category_id: categoryId || undefined },
      signal,
    }).then(({ data }) => {
      if (!Array.isArray(data.data) || !data.meta) throw new Error("Invalid catalog");
      if (!signal.aborted) setResult(data);
    }).catch(() => {
      if (!signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [page, pricing, categoryId, failed]);

  function changePage(number) {
    setResult(null);
    setPage(number);
  }

  return (
    <main className="course-catalog">
      <header>
        <div>
          <strong>TRENEDU</strong>
          <h1>Browse courses</h1>
          {/* Placeholder for shared catalog navigation. */}
          <Link to="/categories">Browse categories</Link>
          {categoryId && <> · <Link to="/courses">Clear category filter</Link></>}
        </div>
        <select aria-label="Filter by price" value={pricing} disabled={!result}
          onChange={(event) => {
            setPricing(event.target.value);
            changePage(1);
          }}>
          <option value="">All prices</option>
          <option value="free">Free</option>
          <option value="paid">Paid</option>
        </select>
      </header>
      {failed && (
        <div role="alert">
          <p>We couldn’t load the courses.</p>
          <button onClick={() => setFailed(false)}>Try again</button>
        </div>
      )}
      {!failed && !result && <p role="status">Loading courses…</p>}
      {result && (
        <>
          {!result.data.length && <p role="status">No courses found.</p>}
          <div className="course-grid">
            {result.data.map(course => <CourseCard key={course.id} course={course} />)}
          </div>
          {result.meta.last_page > 1 && (
            <nav aria-label="Course pages">
              <button disabled={page === 1} onClick={() => changePage(page - 1)}>Previous</button>
              Page {page} of {result.meta.last_page}
              <button disabled={page === result.meta.last_page} onClick={() => changePage(page + 1)}>Next</button>
            </nav>
          )}
        </>
      )}
    </main>
  );
}
