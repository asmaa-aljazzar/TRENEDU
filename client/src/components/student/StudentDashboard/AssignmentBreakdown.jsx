import DashboardIcon from "./DashboardIcon";

const assignments = [
  { id: "submitted", label: "Submitted", count: 18 },
  { id: "review", label: "In Review", count: 6 },
  { id: "remaining", label: "Remaining", count: 8 },
];
const total = assignments.reduce((sum, item) => sum + item.count, 0);

export default function AssignmentBreakdown() {
  return (
    <section className="dashboard-panel assignment-breakdown" id="assignments" aria-labelledby="assignment-title">
      <div className="dashboard-panel-head">
        <h2 id="assignment-title">Assignment Breakdown</h2>
        <span className="panel-icon"><DashboardIcon name="assignments" size={17} /></span>
      </div>
      <div className="assignment-bar" aria-hidden="true">
        {assignments.map(({ id, count }) => (
          <span key={id} className={"assignment-" + id} style={{ flexGrow: count }} />
        ))}
      </div>
      <ul className="assignment-legend" aria-label={total + " assignments"}>
        {assignments.map(({ id, label, count }) => (
          <li key={id}>
            <span className={"assignment-dot assignment-" + id} aria-hidden="true" />
            {label} <strong>{count}</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}
