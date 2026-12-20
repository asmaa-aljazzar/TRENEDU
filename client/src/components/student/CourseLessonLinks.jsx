import { Link } from "react-router-dom";

export default function CourseLessonLinks({ lessons }) {
  return (
    <ol className="course-lesson-links">
      {lessons.map((lesson) => (
        <li key={lesson.id} value={lesson.position}>
          <Link className="button secondary" to={lesson.path}>{lesson.title}</Link>
        </li>
      ))}
    </ol>
  );
}
