import { Link } from "react-router-dom";

export default function CategoryList({ categories }) {
  return (
    <ul className="grid list-none grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-4 p-0" aria-label="Course categories">
      {categories.map(category => (
        <li key={category.id}>
          {/* Placeholder for the shared category card. */}
          <Link className="block rounded-lg border border-[var(--line)] bg-[var(--paper)] p-4 text-[var(--wine)] shadow-[var(--panel-shadow)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[var(--raised-shadow)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--wine)]" to={`/courses?category_id=${encodeURIComponent(category.id)}`}>{category.name}</Link>
        </li>
      ))}
    </ul>
  );
}
