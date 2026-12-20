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
  const metrics = [
    ["Owned courses", dashboard.totals.courses.total],
    ["Enrollment records", dashboard.totals.enrollments.total],
    ["Pending submissions", dashboard.totals.pending_submissions],
  ];
  return (
    <>
      <div className={styles.metrics}>
        {metrics.map(([label, value]) => <section className={styles.panel} key={label}>
          <h2>{label}</h2><strong>{value}</strong>
          {label === "Pending submissions" && <p><Link className="button secondary" to="/instructor/submissions">Open grading queue</Link></p>}
        </section>)}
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

export default function InstructorAnalytics() {
  const resource = useResource(fetchInstructorReporting);
  return (
    <section className={styles.page} aria-labelledby="teaching-overview">
      <div className={styles.content}>
        <h1 id="teaching-overview">Teaching overview</h1>
        <p className={styles.muted}>Review enrollment, learner progress, assessments, and ratings for your courses.</p>
        <ReportContent resource={resource} loadingVariant="dashboard">{(data) => <TeachingReport {...data} />}</ReportContent>
      </div>
    </section>
  );
}
