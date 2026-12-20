import { Link } from "react-router-dom";
import LessonMetadata from "./LessonMetadata";
import "./CourseLessonLinks.css";

export default function CourseLessonLinks({ lessons }) {
  return (
    <ol className="course-lesson-links" role="list">
      {lessons.map((lesson) => (
        <li key={lesson.id} value={lesson.position}>
          <Link className="course-lesson-links__row" to={lesson.path}>
            <span className="course-lesson-links__position" aria-hidden="true">{lesson.position}</span>
            <span className="course-lesson-links__content">
              <strong>{lesson.title}</strong>
              <LessonMetadata lesson={lesson} />
            </span>
            <span className="course-lesson-links__arrow" aria-hidden="true">→</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
