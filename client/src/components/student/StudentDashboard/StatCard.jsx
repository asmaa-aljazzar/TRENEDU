import { dashboardClass } from "../../../pages/student/dashboardStyles";
import { Link } from "react-router-dom";
import DashboardIcon from "./DashboardIcon";

export default function StatCard({ label, value, unit, icon, progress, action, to }) {
  return (
    <article className={dashboardClass("dashboard-panel stat-card")}>
      <div className={dashboardClass("stat-label")}>
        <span className={dashboardClass("stat-icon")}><DashboardIcon name={icon} size={17} /></span>
        <h2>{label}</h2>
      </div>
      <p className={dashboardClass("stat-value")}>{value}{unit && <span>{unit}</span>}</p>
      {action && (
        <Link className={dashboardClass("button secondary stat-action")} to={to}>
          {action}<DashboardIcon name="arrow" size={15} />
        </Link>
      )}
      {progress !== undefined && (
        <div className={dashboardClass("stat-progress")}>
          <div><span>Overall progress</span><strong>{progress}%</strong></div>
          <progress className={dashboardClass("dashboard-progress")} aria-label="Overall course progress" value={progress} max={100} />
        </div>
      )}
    </article>
  );
}
