import Dropdown from "../components/shared/Dropdown";
import DashboardIcon from "../components/student/StudentDashboard/DashboardIcon";
import { Link, useSearchParams } from "react-router-dom";
import { usePaymentResource as useResource } from "../features/payments/paymentView.js";
import styles from "../features/payments/Payments.module.css";
import { AssessmentReport, CourseReviews, EnrollmentReport, ReportContent } from "../features/reporting/ReportSections.jsx";
import { fetchInstructorReporting, ownedCourse } from "../features/reporting/instructorReports.js";
import studio from "./InstructorAnalytics.module.css";

const shortcuts = [
  { title: "Add a lesson", description: "Build out your course content", icon: "film", to: "/instructor/courses#course-lessons" },
  { title: "Create an assessment", description: "Set an assignment or quiz", icon: "assignments", to: "/instructor/quizzes" },
  { title: "Review submissions", description: "Grade work and share feedback", icon: "feedback", to: "/instructor/submissions" },
];

function TeachingReport({ dashboard, courses }) {
  const [search, setSearch] = useSearchParams();
  const course = ownedCourse(courses, search.get("course"));
  const coursePath = course && `/instructor/courses/${course.id}`;
  const courseStatuses = [
    ["Draft", dashboard.totals.courses.draft],
    ["In review", dashboard.totals.courses.pending_review],
    ["Published", dashboard.totals.courses.published],
    ["Rejected", dashboard.totals.courses.rejected],
    ["Archived", dashboard.totals.courses.archived],
  ];
  const enrollmentStatuses = [
    ["Active", dashboard.totals.enrollments.active],
    ["Completed", dashboard.totals.enrollments.completed],
    ["Revoked", dashboard.totals.enrollments.revoked],
  ];
  const courseEnrollments = [...dashboard.courses]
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
          <h2 id="studio-snapshot">Studio snapshot</h2>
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
      <div className={`${styles.charts} ${studio.charts}`}>
        <BarChart title="Course status" rows={courseStatuses} />
        <BarChart title="Enrollment status" rows={enrollmentStatuses} />
        <BarChart title="Enrollments by course" rows={courseEnrollments} empty="No course enrollments yet." />
      </div>
      <section className={studio.section} aria-labelledby="studio-course-insights">
        <div className={studio.sectionHeading}>
          <h2 id="studio-course-insights">Course insights</h2>
        </div>
        <div className={studio.insights}>
          {courses.length === 0 ? <p>No courses are available for reporting.</p> : (
            <aside className={studio.insightsFilters} aria-label="Course insights filters">
              <Dropdown label="Course" value={course?.id ?? ""} onChange={value => setSearch({ course: value })}>
                {!course && <option value="" disabled>Select a course you own</option>}
                {courses.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
              </Dropdown>
              {course && <Link className={studio.textLink} to={`/instructor/enrolled-students?course=${course.id}`}>View selected course roster <DashboardIcon name="arrow" size={16} /></Link>}
            </aside>
          )}
          {!course && courses.length > 0 && <p role="alert">The requested course is unavailable for this account.</p>}
          {course && (
            <div className={styles.reportSections} key={course.id}>
              <EnrollmentReport coursePath={coursePath} />
              <AssessmentReport coursePath={coursePath} />
              <CourseReviews coursePath={coursePath} />
            </div>
          )}
        </div>
      </section>
    </>
  );
}

function BarChart({ title, rows, empty }) {
  const maximum = Math.max(1, ...rows.map(([, value]) => value));

  return (
    <section className={`${styles.panel} ${styles.chart}`} aria-label={title}>
      <h2>{title}</h2>
      {rows.length ? <ul>
        {rows.map(([label, value]) => (
          <li key={label}>
            <span className={styles.chartLabel}>{label}</span>
            <span className={styles.chartTrack} aria-hidden="true">
              <span className={styles.chartBar} style={{ width: `${(value / maximum) * 100}%` }} />
            </span>
            <strong>{value}</strong>
          </li>
        ))}
      </ul> : <p>{empty}</p>}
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
        {shortcuts.map(({ title, description, icon, to }) => (
          <Link className={studio.shortcut} to={to} key={to}>
            <span className={studio.icon}><DashboardIcon name={icon} /></span>
            <span><strong>{title}</strong><small>{description}</small></span>
            <DashboardIcon name="arrow" size={16} />
          </Link>
        ))}
      </nav>
      <ReportContent resource={resource} loadingVariant="dashboard">{(data) => <TeachingReport {...data} />}</ReportContent>
    </section>
  );
}
