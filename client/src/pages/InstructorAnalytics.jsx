import Dropdown from "../components/shared/Dropdown";
import { Link, useSearchParams } from "react-router-dom";
import { usePaymentResource as useResource } from "../features/payments/paymentView.js";
import styles from "../features/payments/Payments.module.css";
import { AssessmentReport, CourseReviews, EnrollmentReport, ReportContent } from "../features/reporting/ReportSections.jsx";
import { fetchInstructorReporting, ownedCourse } from "../features/reporting/instructorReports.js";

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
    ["Owned courses", dashboard.totals.courses.total],
    ["Enrollment records", dashboard.totals.enrollments.total],
    ["Pending submissions", dashboard.totals.pending_submissions],
  ];
  return (
    <>
      <nav className={`${styles.actions} ${styles.dashboardActions}`} aria-label="Instructor actions">
        <Link className={styles.button} to="/instructor/courses#new-course">Create a course</Link>
        <Link className={styles.secondary} to="/instructor/courses#course-lessons">Add a lesson</Link>
        <Link className={styles.secondary} to="/instructor/quizzes">
          Create an assignment or quiz
        </Link>
      </nav>
      <div className={styles.metrics}>
        {metrics.map(([label, value]) => <section className={styles.panel} key={label}>
          <h2>{label}</h2><strong>{value}</strong>
          {label === "Pending submissions" && <p><Link className="button secondary" to="/instructor/submissions">Open grading queue</Link></p>}
        </section>)}
      </div>
      <div className={styles.charts}>
        <BarChart title="Course status" rows={courseStatuses} />
        <BarChart title="Enrollment status" rows={enrollmentStatuses} />
        <BarChart title="Enrollments by course" rows={courseEnrollments} empty="No course enrollments yet." />
      </div>
      {courses.length === 0 ? <p>No courses are available for reporting.</p> : (
        <div className={styles.filter}>
          <Dropdown label="Course" value={course?.id ?? ""} onChange={value => setSearch({ course: value })}>
            {!course && <option value="" disabled>Select a course you own</option>}
            {courses.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
          </Dropdown>
        </div>
      )}
      {!course && courses.length > 0 && <p role="alert">The requested course is unavailable for this account.</p>}
      {course && (
        <div className={styles.reportSections} key={course.id}>
          <Link className="button secondary" to={`/instructor/enrolled-students?course=${course.id}`}>View selected course roster</Link>
          <EnrollmentReport coursePath={coursePath} />
          <AssessmentReport coursePath={coursePath} />
          <CourseReviews coursePath={coursePath} />
        </div>
      )}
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
    <section className={styles.page} aria-labelledby="teaching-overview">
      <div className={styles.content}>
        <h1 id="teaching-overview">Instructor dashboard</h1>
        <p className={styles.muted}>Review enrollment, learner progress, assessments, and ratings for your courses.</p>
        <ReportContent resource={resource} loadingVariant="dashboard">{(data) => <TeachingReport {...data} />}</ReportContent>
      </div>
    </section>
  );
}
