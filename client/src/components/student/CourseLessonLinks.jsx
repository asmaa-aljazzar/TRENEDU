import { Link } from "react-router-dom";
import LessonMetadata from "./LessonMetadata";
import "./CourseLessonLinks.css";

function LessonRow({ lesson }) {
  return <>
    <span className="course-lesson-links__position" aria-hidden="true">{lesson.position}</span>
    <span className="course-lesson-links__content">
      <strong>{lesson.title}</strong>
      <LessonMetadata lesson={lesson} />
    </span>
    {lesson.path
      ? <span className="course-lesson-links__arrow" aria-hidden="true">→</span>
      : <span className="course-lesson-links__locked">Locked</span>}
  </>;
}

export default function CourseLessonLinks({ lessons }) {
  return (
    <ol className="course-lesson-links" role="list">
      {lessons.map((lesson) => (
        <li key={lesson.id ?? lesson.position} value={lesson.position}>
          {lesson.path
            ? <Link className="course-lesson-links__row" to={lesson.path}><LessonRow lesson={lesson} /></Link>
            : <div className="course-lesson-links__row"><LessonRow lesson={lesson} /></div>}
        </li>
      ))}
    </ol>
  );
}
