import { dashboardClass } from "../../../pages/student/dashboardStyles";
import { useState } from "react";

const weekday = new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" });

export default function LearningActivityChart({ activity }) {
  const [selected, setSelected] = useState(null);
  const step = Math.max(1, Math.ceil(Math.max(...activity.map((day) => day.completed_lessons), 0) / 4));
  const ticks = [4 * step, 3 * step, 2 * step, step, 0];

  return (
    <section className={dashboardClass("dashboard-panel learning-activity")} id="activity" aria-labelledby="activity-title">
      <div className={dashboardClass("dashboard-panel-head")}>
        <div><h2 id="activity-title">Learning Activity</h2><p>Lessons completed in the last seven days (UTC)</p></div>
      </div>
      <div className={dashboardClass("activity-chart")}>
        <div className={dashboardClass("activity-axis")} aria-hidden="true">
          {ticks.map((count) => <span key={count}>{count}</span>)}
        </div>
        <div className={dashboardClass("activity-plot")}>
          <div className={dashboardClass("activity-grid")} aria-hidden="true" />
          <ul className={dashboardClass("activity-bars")}>
            {activity.map(({ date, completed_lessons: count }) => {
              const day = weekday.format(new Date(date));
              return (
                <li key={date} className={dashboardClass("activity-column")}>
                  <div className={dashboardClass("activity-track")}>
                    <button type="button" className={dashboardClass("activity-bar")} aria-label={day + ", " + count + " lessons completed"}
                      aria-pressed={date === selected} style={{ "--bar-height": (count / ticks[0]) * 100 + "%" }}
                      onClick={() => setSelected(date)}>
                      {date === selected && <span className={dashboardClass("activity-tooltip")} aria-hidden="true">{count} lessons</span>}
                    </button>
                  </div>
                  <span className={dashboardClass("activity-label")}>{day}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
