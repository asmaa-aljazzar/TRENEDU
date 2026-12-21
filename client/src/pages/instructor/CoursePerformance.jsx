import { Link, Navigate, useLocation } from "react-router-dom";
import { useState } from "react";
import { MutationState, RequestState } from "../../components/shared/ui";
import CoursePerformanceReport from "../../components/instructor/CoursePerformance/CoursePerformanceReport";
import { useAsyncAction, useResource } from "../../hooks/useApi";
import Dropdown from "../../components/shared/Dropdown";
import api from "../../services/api";

function DownloadCourseReport() {
  const premium = useResource("/instructor/premium");
  const courses = useResource(premium.data?.active ? "/instructor/courses" : null, true);
  const [courseId, setCourseId] = useState("");
  const download = useAsyncAction();

  async function exportReport() {
    const blob = await download.run(async () => {
      const response = await api.get(`/instructor/courses/${courseId}/report.csv`, { responseType: "blob" });
      return response.data;
    });
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `course-${courseId}-grades-and-progress.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <section className="panel">
    <h2>Grades and progress export</h2>
    <RequestState resource={premium} compact>
      {premium.data && (premium.data.active ? <RequestState resource={courses} compact>
        <Dropdown label="Course to export" value={courseId} onChange={setCourseId}>
          <option value="">Select a course</option>
          {courses.data?.map(course => <option key={course.id} value={course.id}>{course.title}</option>)}
        </Dropdown>
        <button type="button" disabled={!courseId || download.pending} onClick={exportReport}>Download CSV</button>
        <MutationState mutation={download} />
      </RequestState> : <Link className="button secondary" to="/instructor/billing">Get Premium for CSV exports</Link>)}
    </RequestState>
  </section>;
}

export default function CoursePerformance() {
  const report = useResource("/instructor/dashboard");
  const location = useLocation();

  if (report.error?.response?.status === 401) {
    return <Navigate replace to="/login" state={{ from: location.pathname + location.search }} />;
  }

  return (
    <section className="mx-auto max-w-[1120px] [&>section]:mt-7" aria-labelledby="course-performance-title">
      <header className="performance-header flex flex-wrap items-center justify-between gap-3">
        <h1 className="m-0 text-[clamp(1.8rem,5vw,2.8rem)]" id="course-performance-title">Course performance reports</h1>
      </header>
      {report.error?.response?.status === 403
        ? <p role="alert">An active, approved instructor account is required.</p>
        : <RequestState resource={report} loadingVariant="table" loadingLabel="Loading course performance…">
          {report.data && <>
            <div className="actions">
              <Link className="button secondary" to="/instructor/enrolled-students">View enrolled students</Link>
              <Link className="button secondary" to="/instructor/analytics">View teaching analytics</Link>
            </div>
            <CoursePerformanceReport report={report.data} exportPanel={<DownloadCourseReport />} />
          </>}
        </RequestState>}
    </section>
  );
}
