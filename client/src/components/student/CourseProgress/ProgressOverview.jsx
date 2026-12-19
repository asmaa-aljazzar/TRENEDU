import { Link } from "react-router-dom";

export default function ProgressOverview({ summary, lessons }) {
  return (
    <>
      {/* Placeholder for the shared progress summary. */}
      <section>
        <h2>Progress summary</h2>
        <p>{summary.completed_lessons} of {summary.total_lessons} lessons completed ({summary.completion_percentage}%)</p>
        <progress aria-label="Course completion" max={100} value={summary.completion_percentage} />
      </section>
      {/* Placeholder for the shared lesson status list. */}
      <section>
        <h2>Lesson progress</h2>
        {lessons.length === 0 ? <p>No lessons available for this course.</p> : (
          <ol>
            {lessons.map(lesson => (
              <li key={lesson.id}>
                <Link className="button secondary" to={lesson.path}>{lesson.title}</Link>
                {" — "}{lesson.completed ? "Completed" : "Incomplete"}
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
