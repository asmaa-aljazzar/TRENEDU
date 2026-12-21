function formatDate(value) {
  return value ? new Date(value).toLocaleDateString() : "—";
}

export default function EnrollmentTable({ enrollments }) {
  if (!enrollments.length) return <p>No enrollments match this view.</p>;

  return (
    <div className="enrollment-table overflow-x-auto rounded-[var(--panel-radius)] border border-[var(--line)] bg-[var(--paper)]" role="region" aria-label="Enrollment records" tabIndex={0}>
      {/* Placeholder for the shared table. */}
      <table className="w-full min-w-[32rem] border-collapse text-start [&_th]:border-b [&_th]:border-[var(--line)] [&_th]:p-3 [&_td]:border-b [&_td]:border-[var(--line)] [&_td]:p-3" aria-label="Enrolled students">
        <thead className="bg-[var(--sand)]">
          <tr>
            <th scope="col">Student ID</th>
            <th scope="col">Status</th>
            <th scope="col">Enrolled</th>
            <th scope="col">Completed</th>
            <th scope="col">Revoked</th>
          </tr>
        </thead>
        <tbody>
          {enrollments.map(enrollment => (
            <tr key={enrollment.id}>
              <th scope="row">{enrollment.student_id}</th>
              <td>{enrollment.status}</td>
              <td>{formatDate(enrollment.enrolled_at)}</td>
              <td>{formatDate(enrollment.completed_at)}</td>
              <td>{formatDate(enrollment.revoked_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
