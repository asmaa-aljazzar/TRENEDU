import Dropdown from "../components/shared/Dropdown";
import DashboardIcon from "../components/student/StudentDashboard/DashboardIcon";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { usePaymentResource as useResource } from "../features/payments/paymentView.js";
import { AssessmentReport, CourseReviews, EnrollmentReport, ReportContent } from "../features/reporting/ReportSections.jsx";
import { fetchInstructorReporting, ownedCourse } from "../features/reporting/instructorReports.js";
import studio from "./InstructorAnalytics.module.css";

const shortcuts = [
  { title: "Add a lesson", icon: "film", to: "/instructor/courses#course-lessons" },
  { title: "Create an assessment", icon: "assignments", to: "/instructor/quizzes" },
  { title: "Review submissions", icon: "feedback", to: "/instructor/submissions" },
];

const reports = [
  ["Learner progress", EnrollmentReport],
  ["Assessment performance", AssessmentReport],
  ["Course ratings", CourseReviews],
];

function TeachingReport({ dashboard, courses }) {
  const [search, setSearch] = useSearchParams();
  const [selectedReport, setSelectedReport] = useState(0);
  const Report = reports[selectedReport][1];
  const course = ownedCourse(courses, search.get("course"));
  const coursePath = course && `/instructor/courses/${course.id}`;
  const courseStatuses = [
    ["Published", dashboard.totals.courses.published, "green"],
    ["Draft", dashboard.totals.courses.draft, "wine"],
    ["In review", dashboard.totals.courses.pending_review, "gold"],
    ["Rejected", dashboard.totals.courses.rejected, "rose"],
    ["Archived", dashboard.totals.courses.archived, "slate"],
  ];
  const enrollmentStatuses = [
    ["Active", dashboard.totals.enrollments.active, "wine"],
    ["Completed", dashboard.totals.enrollments.completed, "green"],
    ["Revoked", dashboard.totals.enrollments.revoked, "slate"],
  ];
  const courseEnrollments = [...dashboard.courses]
    .filter((item) => item.enrollments_count > 0)
    .sort((left, right) => right.enrollments_count - left.enrollments_count)
    .slice(0, 5)
    .map((item) => [item.title, item.enrollments_count]);
  const metrics = [
    ["Owned courses", dashboard.totals.courses.total, "courses", "/instructor/courses"],
    ["Enrollment records", dashboard.totals.enrollments.total, "students", "/instructor/enrolled-students"],
    ["Pending submissions", dashboard.totals.pending_submissions, "feedback", "/instructor/submissions"],
  ];
  return (
    <>
      <section className={studio.section} aria-labelledby="studio-snapshot">
        <div className={studio.sectionHeading}>
          <h2 id="studio-snapshot">Teaching overview</h2>
          <Link className={studio.textLink} to="/instructor/course-performance">Course performance <DashboardIcon name="arrow" size={16} /></Link>
        </div>
        <ul className={studio.metrics}>
          {metrics.map(([label, value, icon, to]) => <li key={label}>
            <Link className={studio.metric} to={to}>
              <span className={studio.icon}><DashboardIcon name={icon} /></span>
              <span><strong>{value}</strong><span className={studio.metricLabel}>{label}</span></span>
              <DashboardIcon name="arrow" size={16} />
            </Link>
          </li>)}
        </ul>
      </section>
      <div className={studio.charts}>
        <DonutChart title="Course status" unit="courses" rows={courseStatuses} />
        <DonutChart title="Enrollment status" unit="enrollments" rows={enrollmentStatuses} />
        <BarChart rows={courseEnrollments} />
      </div>
      <section className={studio.section} aria-labelledby="studio-course-insights">
        <div className={studio.sectionHeading}>
          <h2 id="studio-course-insights">Course insights</h2>
        </div>
        {courses.length === 0 ? <p>No courses are available for reporting.</p> : (
          <div className={studio.courseFilter}>
            <Dropdown label="Course" value={course?.id ?? ""} onChange={value => setSearch({ course: value })}>
              {!course && <option value="" disabled>Select a course you own</option>}
              {courses.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
            </Dropdown>
          </div>
        )}
        {!course && courses.length > 0 && <p role="alert">The requested course is unavailable for this account.</p>}
        {course && (
          <div key={course.id}>
            <div className={studio.reportToolbar}>
              <div className={studio.reportChoices} role="group" aria-label="Course reports">
                {reports.map(([label], index) => <button type="button" key={label}
                  aria-pressed={selectedReport === index} onClick={() => setSelectedReport(index)}>{label}</button>)}
              </div>
              <Link className={studio.textLink} to={`/instructor/enrolled-students?course=${course.id}`}>View course roster <DashboardIcon name="arrow" size={16} /></Link>
            </div>
            <Report coursePath={coursePath} />
          </div>
        )}
      </section>
    </>
  );
}

function DonutChart({ title, unit, rows }) {
  const total = rows.reduce((sum, [, value]) => sum + value, 0);
  let count = 0;
  const stops = rows.filter(([, value]) => value > 0).map(([, value, color]) => {
    const start = count / total * 100;
    count += value;
    return `var(--chart-${color}) ${start}% ${count / total * 100}%`;
  });
  const background = total ? `conic-gradient(${stops.join(", ")})` : "var(--sand)";
  return <section className={studio.chart} aria-label={title}>
    <h3>{title}</h3>
    <div className={studio.donutContent}>
      <div className={studio.donut} style={{ background }} aria-hidden="true">
        <div><strong>{total}</strong><span>{unit}</span></div>
      </div>
      <ul className={studio.legend}>
        {rows.map(([label, value, color]) => <li key={label}>
          <span className={studio.swatch} style={{ background: `var(--chart-${color})` }} aria-hidden="true" />
          <span>{label}</span><strong>{value}</strong>
        </li>)}
      </ul>
    </div>
  </section>;
}

function BarChart({ rows }) {
  const maximum = Math.max(1, ...rows.map(([, value]) => value));

  return (
    <section className={`${studio.chart} ${studio.ranking}`} aria-label="Enrollments by course">
      <div className={studio.rankingHeader}>
        <h3>Enrollments by course</h3>
        <p>Among recently updated courses</p>
      </div>
      {rows.length ? <ul className={studio.barList}>
        {rows.map(([label, value]) => (
          <li key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
            <span className={studio.barTrack} aria-hidden="true">
              <span style={{ width: `${(value / maximum) * 100}%` }} />
            </span>
          </li>
        ))}
      </ul> : <p>No course enrollments yet.</p>}
    </section>
  );
}

export default function InstructorAnalytics() {
  const resource = useResource(fetchInstructorReporting);
  return (
    <section className={studio.dashboard} aria-labelledby="teaching-overview">
      <header className={studio.hero}>
        <div className={studio.heroContent}>
          <p className={studio.kicker}>Instructor dashboard</p>
          <h1 id="teaching-overview">Creator’s Studio</h1>
          <p>Build courses, review student work, and follow your teaching progress.</p>
          <Link className="button secondary" to="/instructor/courses#new-course">
            <DashboardIcon name="camera" /> Create a course
          </Link>
        </div>
        <div className={studio.heroPhoto} aria-hidden="true" />
      </header>
      <nav className={studio.shortcuts} aria-label="Instructor actions">
        {shortcuts.map(({ title, icon, to }) => (
          <Link className={studio.shortcut} to={to} key={to}>
            <span className={studio.icon}><DashboardIcon name={icon} /></span>
            <strong>{title}</strong>
            <DashboardIcon name="arrow" size={16} />
          </Link>
        ))}
      </nav>
      <ReportContent resource={resource} loadingVariant="dashboard">{(data) => <TeachingReport {...data} />}</ReportContent>
    </section>
  );
}
