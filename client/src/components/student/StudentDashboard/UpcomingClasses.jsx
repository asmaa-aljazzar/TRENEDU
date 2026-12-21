import { dashboardClass } from "../../../pages/student/dashboardStyles";
import { useState } from "react";
import DashboardIcon from "./DashboardIcon";
import { Link } from "react-router-dom";
import { Pagination } from "../../shared/ui";

const dateTime = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });
const deadlinesPerPage = 10;

export default function UpcomingClasses({ tasks }) {
  const [selectedPage, setPage] = useState(1);
  const pageCount = Math.ceil(tasks.length / deadlinesPerPage);
  const page = Math.min(selectedPage, Math.max(1, pageCount));
  const firstDeadline = (page - 1) * deadlinesPerPage;
  const visibleTasks = tasks.slice(firstDeadline, firstDeadline + deadlinesPerPage);

  return (
    <section className={dashboardClass("dashboard-panel upcoming-classes")} id="schedule" aria-labelledby="schedule-title">
      <div className={dashboardClass("dashboard-panel-head")}>
        <h2 id="schedule-title">Upcoming Deadlines</h2>
        <span className={dashboardClass("panel-icon")}><DashboardIcon name="calendar" size={17} /></span>
      </div>
      {tasks.length ? (
        <ul className={dashboardClass("schedule-list")}>
          {visibleTasks.map((task) => (
            <li key={task.id}>
              <span className={dashboardClass("class-icon")}><DashboardIcon name={task.type === "quiz" ? "courses" : "assignments"} size={18} /></span>
              <div>
                <strong><Link className="button secondary" to={`/student/courses/${task.course.id}/lessons/${task.lesson.id}/tasks/${task.id}`}>{task.title}</Link></strong>
                <p>{task.course.title} · <time dateTime={task.due_at}>{dateTime.format(new Date(task.due_at))}</time></p>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className={dashboardClass("schedule-quiz")}>No upcoming deadlines in the next 14 days.</p>}
      <Pagination page={page} pageCount={pageCount} setPage={setPage} />
    </section>
  );
}
