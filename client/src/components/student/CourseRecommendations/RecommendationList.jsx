import { CourseCard } from "../../../features/courses/CourseCard";

export default function RecommendationList({ courses }) {
  if (!courses.length) {
    return <p className="catalog-entry__empty">No course recommendations available yet.</p>;
  }

  return <div className="cards">
    {courses.map(course => <CourseCard key={course.id} course={course} catalogPath="/student/browse" catalog />)}
  </div>;
}
