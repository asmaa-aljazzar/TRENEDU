import { dashboardClass } from "../../../pages/student/dashboardStyles";
import { useState } from "react";
import DashboardIcon from "./DashboardIcon";

const percentage = new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 1 });

export default function AssignmentBreakdown({ counts }) {
  const [highlighted, setHighlighted] = useState(null);
  const assignments = [
    { id: "submitted", label: "Graded", count: counts.graded, start: 0 },
    { id: "review", label: "In review", count: counts.in_review, start: counts.graded },
    { id: "remaining", label: "Remaining", count: counts.remaining, start: counts.graded + counts.in_review },
  ];
  const active = assignments.find(({ id, count }) => id === highlighted && count > 0);

  return (
    <section className={dashboardClass("dashboard-panel assignment-breakdown")} id="assignments" aria-labelledby="assignment-title">
      <div className={dashboardClass("dashboard-panel-head")}>
        <h2 id="assignment-title">Assignment Breakdown</h2>
        <span className={dashboardClass("panel-icon")}><DashboardIcon name="assignments" size={17} /></span>
      </div>
      {counts.total ? (
        <div className={dashboardClass("assignment-chart")}>
          <div className={dashboardClass("assignment-ring")}>
            <svg viewBox="0 0 100 100" className={dashboardClass("assignment-ring__segments")} aria-label="Assignment distribution">
              {assignments.filter(({ count }) => count > 0).map(({ id, label, count, start }) => {
                const share = count / counts.total;
                return <circle key={id} className={dashboardClass("assignment-segment assignment-" + id)}
                  cx="50" cy="50" r="42" pathLength="100" transform="rotate(-90 50 50)"
                  strokeDasharray={`${share * 100} ${100 - share * 100}`}
                  strokeDashoffset={-100 * start / counts.total}
                  tabIndex={0} role="img" aria-label={`${label}: ${count} (${percentage.format(share)})`}
                  onPointerEnter={() => setHighlighted(id)} onPointerLeave={() => setHighlighted(null)}
                  onFocus={() => setHighlighted(id)} onBlur={() => setHighlighted(null)} />;
              })}
            </svg>
            <div className={dashboardClass("assignment-ring__total")}>
              <strong>{active?.count ?? counts.total}</strong>
              <span>{active ? `${active.label} · ${percentage.format(active.count / counts.total)}` : "Total"}</span>
            </div>
          </div>
          <ul className={dashboardClass("assignment-legend")}>
            {assignments.map(({ id, label, count }) => (
              <li key={id}><span className={"assignment-dot assignment-" + id} aria-hidden="true" />
                {label} <strong>{count}</strong></li>
            ))}
          </ul>
        </div>
      ) : <p className={dashboardClass("schedule-quiz")}>No assignments are available.</p>}
    </section>
  );
}
