import { Link } from "react-router-dom";
import LessonMetadata from "../../../components/student/LessonMetadata";

export default function CourseCurriculum({ lessonId, lessons }) {
    return (
        <aside aria-labelledby="curriculum-heading">
            <h2 id="curriculum-heading">Course curriculum</h2>
            <ol>
                {lessons.map((item) => (
                    <li key={item.id} value={item.position}>
                        <Link to={item.path} aria-current={item.id === lessonId ? "page" : undefined}>
                            <span className="lesson-curriculum__summary">
                                <span>{item.title}</span>
                                <LessonMetadata lesson={item} />
                            </span>
                        </Link>
                    </li>
                ))}
            </ol>
        </aside>
    );
}
