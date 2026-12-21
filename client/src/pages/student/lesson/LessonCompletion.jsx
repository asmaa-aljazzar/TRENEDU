import { Link } from "react-router-dom";

export default function LessonCompletion({ isCompleted, nextLesson }) {
  return <div className="lesson-completion">
    <p role="status">{isCompleted ? "Completed" : "Incomplete"}</p>
    {nextLesson && <Link className={isCompleted ? "button" : "button secondary"} to={nextLesson.path}>
      Next lesson <span aria-hidden="true">→</span>
    </Link>}
  </div>;
}
