function formatDate(value) {
  return value ? new Date(value).toLocaleDateString() : "—";
}

export default function EnrollmentTable({ enrollments }) {
  if (!enrollments.length) return <p>No enrollments match this view.</p>;

  return (
    <div className="enrollment-table" role="region" aria-label="Enrollment records" tabIndex={0}>
      {/* Placeholder for the shared table. */}
      <table aria-label="Enrolled students">
        <thead>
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
