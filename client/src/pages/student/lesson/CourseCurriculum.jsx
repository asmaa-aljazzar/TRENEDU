import { Link } from "react-router-dom";
import LessonMetadata from "../../../components/student/LessonMetadata";
import LessonCompletedBadge from "../../../components/student/LessonCompletedBadge";

export default function CourseCurriculum({ lessonId, lessons, isCompleted }) {
    return (
        <aside aria-labelledby="curriculum-heading">
            <h2 id="curriculum-heading">Course curriculum</h2>
            <ol tabIndex={0} aria-label="Lessons">
                {lessons.map((item) => (
                    <li key={item.id} value={item.position}>
                        <Link to={item.path} aria-current={item.id === lessonId ? "page" : undefined}>
                            <span className="lesson-curriculum__summary">
                                <span className="lesson-curriculum__title">
                                    {item.title}
                                    {(item.id === lessonId ? isCompleted : item.is_completed) && <LessonCompletedBadge />}
                                </span>
                                <LessonMetadata lesson={item} />
                            </span>
                        </Link>
                    </li>
                ))}
            </ol>
        </aside>
    );
}
