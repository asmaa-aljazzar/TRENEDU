import DashboardIcon from "./DashboardIcon";

export default function DashboardHeader({ firstName, date, query, onQueryChange }) {
  const month = new Intl.DateTimeFormat("en", { month: "short", year: "numeric" }).format(new Date(date));
  function showSearchResults(event) {
    event.preventDefault();
    const resultsHeading = document.getElementById("courses-title");
    resultsHeading?.focus();
  }

  return (
    <header className="dashboard-header">
      <div className="dashboard-toolbar">
        <form className="dashboard-search" role="search" onSubmit={showSearchResults}>
          <DashboardIcon name="search" />
          <input type="search" aria-label="Search your courses" placeholder="Search your courses"
            value={query} onChange={(event) => onQueryChange(event.target.value)} />
        </form>
        <a className="dashboard-date" href="#schedule" aria-label={`${month} upcoming deadlines`}>
          <DashboardIcon name="calendar" size={16} />
          <time dateTime={date}>{month}</time>
        </a>
      </div>
      <div className="dashboard-welcome">
        <h1>Welcome, {firstName}.</h1>
        <p>Keep learning, track your progress and see what’s coming up.</p>
      </div>
    </header>
  );
}
