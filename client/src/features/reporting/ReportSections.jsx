import Dropdown from "../../components/shared/Dropdown";
import { useCallback, useState } from "react";
import { getPaymentResource as getResource, usePaymentResource as useResource } from "../payments/paymentView.js";
import styles from "../payments/Payments.module.css";
import { PaymentRequestError, PaymentLoading } from "../payments/PaymentRequestState.jsx";
import { allPages } from "../../services/api.js";

export function ReportContent({ resource, children, loadingVariant = "table" }) {
  if (resource.loading) return <PaymentLoading label="Loading report…" variant={loadingVariant} />;
  if (resource.error) return <PaymentRequestError resource={resource} />;
  return children(resource.data);
}

function ReportList({ path, empty, children, perPage = 6 }) {
  const [page, setPage] = useState(1);
  const load = useCallback((signal) => getResource(path, signal, { page, per_page: perPage }), [path, page, perPage]);
  const resource = useResource(load);
  return (
    <ReportContent resource={resource}>
      {({ data, meta }) => (
        <>
          {data.length ? children(data, meta) : <p>{empty}</p>}
          {meta.last_page > 1 && <nav className={styles.actions} aria-label="Report pages">
            <button className="button secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {meta.current_page} of {meta.last_page}</span>
            <button className="button secondary" disabled={page >= meta.last_page} onClick={() => setPage(page + 1)}>Next</button>
          </nav>}
        </>
      )}
    </ReportContent>
  );
}

function EnrollmentProgress({ coursePath, enrollment }) {
  const path = `${coursePath}/enrollments/${enrollment}/progress`;
  const load = useCallback((signal) => getResource(path, signal), [path]);
  const resource = useResource(load);
  return (
    <ReportContent resource={resource}>
      {({ summary }) => summary.total_lessons === 0 ? <p>This course has no lessons.</p> : (
        <p role="status">{summary.completed_lessons} of {summary.total_lessons} lessons complete ({summary.completion_percentage}%).</p>
      )}
    </ReportContent>
  );
}

export function EnrollmentReport({ coursePath }) {
  const [enrollment, setEnrollment] = useState(null);
  return (
    <section className={styles.panel}>
      <h2>Learner progress</h2>
      <ReportList path={`${coursePath}/enrollments`} empty="No learners are enrolled in this course.">
        {(rows, meta) => (
          <>
            <p>{meta.total} enrollment records</p>
            <div className={styles.progressColumns}>
            <div className={styles.filter}>
              <Dropdown label="Learner on this page" value={rows.some((row) => String(row.id) === enrollment) ? enrollment : ""}
                onChange={value => setEnrollment(value || null)}>
                <option value="">Select a learner</option>
                {rows.map((row) => <option key={row.id} value={row.id}>#{row.student_id} ({row.status})</option>)}
              </Dropdown>
            </div>
            {rows.some((row) => String(row.id) === enrollment) && (
              <EnrollmentProgress key={enrollment} coursePath={coursePath} enrollment={enrollment} />
            )}
            </div>
          </>
        )}
      </ReportList>
    </section>
  );
}

export function CourseReviews({ coursePath }) {
  return (
    <section className={styles.panel}>
      <h2>Course ratings</h2>
      <ReportList path={`${coursePath}/reviews`} empty="This course has no published reviews.">
        {(rows, meta) => (
          <><p>{meta.total} published reviews</p>
            <ul>{rows.map((review) => (
              <li key={review.id}><strong>{review.rating} / 5</strong>{review.comment && <p>{review.comment}</p>}</li>
            ))}</ul></>
        )}
      </ReportList>
    </section>
  );
}

function AssessmentAttempts({ path }) {
  return (
    <ReportList path={path} perPage={15} empty="No submissions for this assessment.">
      {(rows, meta) => (
        <>
          <p>{meta.total} submitted attempts</p>
          <div className={styles.tableScroll} role="region" tabIndex={0} aria-label="Assessment results">
            <table className={styles.table}>
              <thead><tr><th scope="col">Learner</th><th scope="col">Attempt</th>
                <th scope="col">Grade</th><th scope="col">Outcome</th></tr></thead>
              <tbody>{rows.map((row) => <tr key={row.id}>
                <td>#{row.student_id}</td><td>{row.attempt_number}</td>
                <td>{row.grade === null ? "—" : `${row.grade}%`}</td>
                <td>{row.passed === null ? "Awaiting grade" : row.passed ? "Passed" : "Not passed"}</td>
              </tr>)}</tbody>
            </table>
          </div>
        </>
      )}
    </ReportList>
  );
}

function LessonAssessments({ lessonPath }) {
  const [task, setTask] = useState("");
  const load = useCallback((signal) => allPages(`${lessonPath}/tasks`, signal), [lessonPath]);
  const resource = useResource(load);
  return (
    <ReportContent resource={resource}>
      {(tasks) => tasks.length === 0 ? <p>No assessments in this lesson.</p> : (
        <>
          <div className={styles.filter}>
            <Dropdown label="Assessment" value={task} onChange={value => setTask(value)}>
              <option value="">Select an assessment</option>
              {tasks.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
            </Dropdown>
          </div>
          {task && <AssessmentAttempts key={task} path={`${lessonPath}/tasks/${task}/submissions`} />}
        </>
      )}
    </ReportContent>
  );
}

export function AssessmentReport({ coursePath }) {
  const [lesson, setLesson] = useState("");
  const load = useCallback((signal) => allPages(`${coursePath}/lessons`, signal), [coursePath]);
  const resource = useResource(load);
  return (
    <section className={styles.panel}>
      <h2>Assessment performance</h2>
      <ReportContent resource={resource}>
        {(lessons) => lessons.length === 0 ? <p>No lessons in this course.</p> : (
          <>
            <div className={styles.filter}>
              <Dropdown label="Lesson" value={lesson} onChange={value => setLesson(value)}>
                <option value="">Select a lesson</option>
                {lessons.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
              </Dropdown>
            </div>
            {lesson && <LessonAssessments key={lesson} lessonPath={`${coursePath}/lessons/${lesson}`} />}
          </>
        )}
      </ReportContent>
    </section>
  );
}
