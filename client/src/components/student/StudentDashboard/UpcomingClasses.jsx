import DashboardIcon from "./DashboardIcon";

const upcoming = [
  { id: "photography", title: "Reading Natural Light", icon: "camera",
    date: "2026-12-21T15:00", schedule: "Mon, Dec 21 · 15:00", topic: "Photography" },
  { id: "film", title: "Planning Your First Shot", icon: "film",
    date: "2026-12-23T17:30", schedule: "Wed, Dec 23 · 17:30", topic: "Filmmaking" },
];

export default function UpcomingClasses() {
  return (
    <section className="dashboard-panel upcoming-classes" id="schedule" aria-labelledby="schedule-title">
      <div className="dashboard-panel-head">
        <h2 id="schedule-title">Upcoming Classes</h2>
        <span className="panel-icon"><DashboardIcon name="calendar" size={17} /></span>
      </div>
      <ul className="schedule-list">
        {upcoming.map(({ id, title, icon, date, schedule, topic }) => (
          <li key={id}>
            <span className="class-icon"><DashboardIcon name={icon} size={18} /></span>
            <div>
              <strong>{title}</strong>
              <p>{topic} <span aria-hidden="true">·</span> <time dateTime={date}>{schedule}</time></p>
            </div>
          </li>
        ))}
      </ul>
      <p className="schedule-quiz"><DashboardIcon name="clock" size={14} /> Next quiz <time dateTime="2026-12-25">Dec 25</time></p>
    </section>
  );
}
