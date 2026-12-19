import DashboardIcon from "./DashboardIcon";

export default function AssignmentBreakdown({ counts }) {
  const assignments = [
    { id: "submitted", label: "Graded", count: counts.graded },
    { id: "review", label: "In review", count: counts.in_review },
    { id: "remaining", label: "Remaining", count: counts.remaining },
  ];

  return (
    <section className="dashboard-panel assignment-breakdown" id="assignments" aria-labelledby="assignment-title">
      <div className="dashboard-panel-head">
        <h2 id="assignment-title">Assignment Breakdown</h2>
        <span className="panel-icon"><DashboardIcon name="assignments" size={17} /></span>
      </div>
      {counts.total ? (
        <>
          <div className="assignment-bar" aria-hidden="true">
            {assignments.filter(({ count }) => count > 0).map(({ id, count }) => (
              <span key={id} className={"assignment-" + id} style={{ flexGrow: count }} />
            ))}
          </div>
          <ul className="assignment-legend">
            {assignments.map(({ id, label, count }) => (
              <li key={id}><span className={"assignment-dot assignment-" + id} aria-hidden="true" />
                {label} <strong>{count}</strong></li>
            ))}
          </ul>
        </>
      ) : <p className="schedule-quiz">No assignments are available.</p>}
    </section>
  );
}
