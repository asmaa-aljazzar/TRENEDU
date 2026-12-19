import { Link } from "react-router-dom";

export default function CategoryList({ categories }) {
  return (
    <ul className="category-list" aria-label="Course categories">
      {categories.map(category => (
        <li key={category.id}>
          {/* Placeholder for the shared category card. */}
          <Link className="button secondary" to={`/courses?category_id=${encodeURIComponent(category.id)}`}>{category.name}</Link>
        </li>
      ))}
    </ul>
  );
}
