import DashboardIcon from "./DashboardIcon";
import { Link } from "react-router-dom";

const dateTime = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

export default function UpcomingClasses({ tasks }) {
  return (
    <section className="dashboard-panel upcoming-classes" id="schedule" aria-labelledby="schedule-title">
      <div className="dashboard-panel-head">
        <h2 id="schedule-title">Upcoming Deadlines</h2>
        <span className="panel-icon"><DashboardIcon name="calendar" size={17} /></span>
      </div>
      {tasks.length ? (
        <ul className="schedule-list">
          {tasks.map((task) => (
            <li key={task.id}>
              <span className="class-icon"><DashboardIcon name={task.type === "quiz" ? "courses" : "assignments"} size={18} /></span>
              <div>
                <strong><Link className="button secondary" to={`/student/courses/${task.course.id}/lessons/${task.lesson.id}/tasks/${task.id}`}>{task.title}</Link></strong>
                <p>{task.course.title} · <time dateTime={task.due_at}>{dateTime.format(new Date(task.due_at))}</time></p>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="schedule-quiz">No upcoming deadlines in the next 14 days.</p>}
    </section>
  );
}
