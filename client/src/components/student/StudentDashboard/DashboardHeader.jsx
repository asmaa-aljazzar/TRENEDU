import DashboardIcon from "./DashboardIcon";

export default function DashboardHeader({ firstName, query, onQueryChange }) {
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
        <a className="dashboard-date" href="#schedule" aria-label="View schedule for December 2026">
          <DashboardIcon name="calendar" size={16} />
          <span>Dec 2026</span>
        </a>
      </div>
      <div className="dashboard-welcome">
        <h1>Welcome, {firstName}.</h1>
        <p>Keep learning, track your progress and see what’s coming up.</p>
      </div>
    </header>
  );
}
