import { Link } from "react-router-dom";
import Skeleton from "../../../components/shared/loading/Skeleton";

export default function CourseCurriculum({ courseId, lessonId, curriculum }) {
    return (
        <aside aria-labelledby="curriculum-heading">
            <h2 id="curriculum-heading">Course curriculum</h2>

            {!curriculum ? (
                <>
                    <p role="status">Loading curriculum…</p>
                    <ul aria-hidden="true">
                        <li><Skeleton width="85%" /></li>
                        <li><Skeleton width="65%" /></li>
                        <li><Skeleton width="75%" /></li>
                    </ul>
                </>
            ) : curriculum.error ? (
                <p role="alert">Could not load the curriculum.</p>
            ) : curriculum.lessons.length === 0 ? (
                <p>No lessons are available yet.</p>
            ) : (
                <ol>
                    {curriculum.lessons.map((item) => (
                        <li key={item.id}>
                            <Link
                                to={`/student/courses/${courseId}/lessons/${item.id}`}
                                aria-current={String(item.id) === lessonId ? "page" : undefined}
                            >
                                {item.title}
                            </Link>
                        </li>
                    ))}
                </ol>
            )}
        </aside>
    );
}