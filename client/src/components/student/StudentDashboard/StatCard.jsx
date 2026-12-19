import DashboardIcon from "./DashboardIcon";

export default function StatCard({ label, value, unit, icon, progress, action, href, onAction }) {
  return (
    <article className="dashboard-panel stat-card">
      <div className="stat-label">
        <span className="stat-icon"><DashboardIcon name={icon} size={17} /></span>
        <h2>{label}</h2>
      </div>
      <p className="stat-value">{value}{unit && <span>{unit}</span>}</p>
      {progress === undefined ? (
        <a className="stat-action" href={href} onClick={onAction}>
          {action}<DashboardIcon name="arrow" size={15} />
        </a>
      ) : (
        <div className="stat-progress">
          <div><span>Overall progress</span><strong>{progress}%</strong></div>
          <progress aria-label="Overall course progress" value={progress} max={100} />
        </div>
      )}
    </article>
  );
}
