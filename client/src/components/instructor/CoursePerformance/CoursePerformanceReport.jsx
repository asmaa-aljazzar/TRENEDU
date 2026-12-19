function formatMoney(amount, currency) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amount);
}

export default function CoursePerformanceReport({ report }) {
  const { totals, courses, earnings } = report;
  const metrics = [
    ["Published courses", totals.courses.published],
    ["Active enrollments", totals.enrollments.active],
    ["Completed enrollments", totals.enrollments.completed],
    ["Submissions awaiting grading", totals.pending_submissions],
  ];

  return (
    <>
      <dl className="performance-metrics">
        {metrics.map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
      <section>
        <h2>Course enrollments</h2>
        {courses.length === 0 ? <p>You have no courses to report yet.</p> : (
          <>
            <p>Showing {courses.length} of {totals.courses.total} courses, most recently updated first.</p>
            <div className="performance-table" role="region" aria-label="Course enrollments table" tabIndex={0}>
              <table aria-label="Course enrollments">
                <thead><tr><th scope="col">Course</th><th scope="col">Status</th><th scope="col">Total enrollments</th></tr></thead>
                <tbody>
                  {courses.map(course => (
                    <tr key={course.id}>
                      <th scope="row">{course.title}</th>
                      <td className="performance-status">{course.status.replaceAll("_", " ")}</td>
                      <td>{course.enrollments_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
      <section>
        <h2>Recorded earnings across your courses</h2>
        {earnings.length === 0 ? <p>No paid orders contribute to your recorded earnings yet.</p> : (
          <div className="performance-table" role="region" aria-label="Recorded earnings table" tabIndex={0}>
            <table aria-label="Recorded earnings">
              <thead>
                <tr><th scope="col">Currency</th><th scope="col">Paid orders</th><th scope="col">Gross sales</th><th scope="col">Instructor earnings</th></tr>
              </thead>
              <tbody>
                {earnings.map(row => (
                  <tr key={row.currency}>
                    <th scope="row">{row.currency}</th>
                    <td>{row.paid_orders}</td>
                    <td>{formatMoney(row.gross_sales, row.currency)}</td>
                    <td>{formatMoney(row.instructor_earnings, row.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
