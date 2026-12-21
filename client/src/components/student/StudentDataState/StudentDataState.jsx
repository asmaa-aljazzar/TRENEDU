import { dashboardClass } from "../../../pages/student/dashboardStyles";
import { Link, Navigate, useLocation } from "react-router-dom";
import { isVerificationRequired } from "../../../features/student/studentVerification";
import LoadingState from "../../shared/loading/LoadingState";

export function StudentLoginRedirect() {
  const { pathname, search, hash } = useLocation();
  return <Navigate replace to="/login" state={{ from: pathname + search + hash }} />;
}

export default function StudentDataState({ error, retry }) {
  const status = error?.response?.status;
  const { pathname } = useLocation();

  if (!error) {
    return <section className={dashboardClass("dashboard-panel profile-card")}><LoadingState label="Loading student data…" variant="table" /></section>;
  }

  if (status === 401) {
    return <StudentLoginRedirect />;
  }

  if (isVerificationRequired(error)) {
    return <section className={dashboardClass("dashboard-panel profile-card")}>
      <Link className="button secondary" to="/verify-email" state={{ from: pathname }}>Verify your email to continue</Link>
    </section>;
  }

  const message = status === 403
    ? error.response.data?.message || "This account can’t access the student workspace."
    : status >= 500
      ? "Laravel responded with an error. Check the server and database configuration."
      : error.request && !error.response
        ? "Couldn’t reach Laravel. Check that the API server is running and allows this site."
        : error.message || "Couldn’t load student data.";

  return (
    <section className={dashboardClass("dashboard-panel profile-card")}>
      <p className="text-[13px] text-[var(--dashboard-accent-deep)]" role="alert">{message}</p>
      <button type="button" className="secondary mt-3" onClick={retry}>Try again</button>
    </section>
  );
}
