import { dashboardClass } from "../../../pages/student/dashboardStyles";
import DashboardIcon from "./DashboardIcon";

export default function DashboardHeader({ firstName, date }) {
  const month = new Intl.DateTimeFormat("en", { month: "short", year: "numeric" }).format(new Date(date));

  return (
    <header className={dashboardClass("dashboard-header")}>
      <div className={dashboardClass("dashboard-welcome")}>
        <h1>Welcome, {firstName}.</h1>
        <p>Keep learning, track your progress and see what’s coming up.</p>
      </div>
      <a className={dashboardClass("button secondary dashboard-date")} href="#schedule" aria-label={`${month} upcoming deadlines`}>
        <DashboardIcon name="calendar" size={16} />
        <time dateTime={date}>{month}</time>
      </a>
    </header>
  );
}
