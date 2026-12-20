import { Link } from "react-router-dom";

export default function CourseCurriculum({ lessonId, lessons }) {
    return (
        <aside aria-labelledby="curriculum-heading">
            <h2 id="curriculum-heading">Course curriculum</h2>
            <ol>
                {lessons.map((item) => (
                    <li key={item.id} value={item.position}>
                        <Link to={item.path} aria-current={item.id === lessonId ? "page" : undefined}>
                            {item.title}
                        </Link>
                    </li>
                ))}
            </ol>
        </aside>
    );
}
