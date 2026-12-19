import { Link } from "react-router-dom";
import DashboardIcon from "./DashboardIcon";

export default function StatCard({ label, value, unit, icon, progress, action, to }) {
  return (
    <article className="dashboard-panel stat-card">
      <div className="stat-label">
        <span className="stat-icon"><DashboardIcon name={icon} size={17} /></span>
        <h2>{label}</h2>
      </div>
      <p className="stat-value">{value}{unit && <span>{unit}</span>}</p>
      {action && (
        <Link className="button secondary stat-action" to={to}>
          {action}<DashboardIcon name="arrow" size={15} />
        </Link>
      )}
      {progress !== undefined && (
        <div className="stat-progress">
          <div><span>Overall progress</span><strong>{progress}%</strong></div>
          <progress aria-label="Overall course progress" value={progress} max={100} />
        </div>
      )}
    </article>
  );
}
