import CourseCard from "../ShowAllCourses/CourseCard";

export default function RecommendationList({ courses }) {
  return (
    <>
      {/* Placeholder for the shared recommendation list and empty state. */}
      {courses.length === 0 ? <p>No course recommendations available.</p> : (
        <div className="course-grid">
          {courses.map(course => <CourseCard key={course.id} course={course} catalogPath="/student/browse" />)}
        </div>
      )}
    </>
  );
}
