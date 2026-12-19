import { Link, Navigate, useLocation } from "react-router-dom";
import { RequestState } from "../../components/shared/ui";
import CoursePerformanceReport from "../../components/instructor/CoursePerformance/CoursePerformanceReport";
import { useResource } from "../../hooks/useApi";
import "./CoursePerformance.css";

export default function CoursePerformance() {
  const report = useResource("/instructor/dashboard");
  const location = useLocation();

  if (report.error?.response?.status === 401) {
    return <Navigate replace to="/login" state={{ from: location.pathname + location.search }} />;
  }

  return (
    <section className="course-performance" aria-labelledby="course-performance-title">
      <header className="performance-header">
        <h1 id="course-performance-title">Course performance reports</h1>
      </header>
      {report.error?.response?.status === 403
        ? <p role="alert">An active, approved instructor account is required.</p>
        : <RequestState resource={report} loadingVariant="table" loadingLabel="Loading course performance…">
          {report.data && <>
            <div className="actions">
              <Link className="button secondary" to="/instructor/enrolled-students">View enrolled students</Link>
              <Link className="button secondary" to="/instructor/analytics">View teaching analytics</Link>
            </div>
            <CoursePerformanceReport report={report.data} />
          </>}
        </RequestState>}
    </section>
  );
}
