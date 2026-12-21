const performanceTableClass = 'overflow-x-auto rounded-[var(--panel-radius)] border border-[var(--line)] bg-[var(--paper)] [&_table]:w-full [&_table]:min-w-[33rem] [&_table]:border-collapse [&_table]:text-start [&_th]:border-b [&_th]:border-[var(--line)] [&_th]:p-3 [&_td]:border-b [&_td]:border-[var(--line)] [&_td]:p-3 [&_thead]:bg-[var(--sand)]';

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
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-4 [&>div]:rounded-[var(--panel-radius)] [&>div]:border [&>div]:border-[var(--line)] [&>div]:bg-[var(--paper)] [&>div]:p-4 [&>div]:shadow-[var(--panel-shadow)] [&_dd]:mt-1 [&_dd]:mb-0 [&_dd]:text-[1.75rem] [&_dd]:font-bold">
        {metrics.map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
      <section className="mt-7">
        <h2>Course enrollments</h2>
        {courses.length === 0 ? <p>You have no courses to report yet.</p> : (
          <>
            <p>Showing {courses.length} of {totals.courses.total} courses, most recently updated first.</p>
            <div className={performanceTableClass} role="region" aria-label="Course enrollments table" tabIndex={0}>
              <table aria-label="Course enrollments">
                <thead><tr><th scope="col">Course</th><th scope="col">Status</th><th scope="col">Total enrollments</th></tr></thead>
                <tbody>
                  {courses.map(course => (
                    <tr key={course.id}>
                      <th scope="row">{course.title}</th>
                      <td className="capitalize">{course.status.replaceAll("_", " ")}</td>
                      <td>{course.enrollments_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
      <section className="mt-7">
        <h2>Recorded earnings across your courses</h2>
        {earnings.length === 0 ? <p>No paid orders contribute to your recorded earnings yet.</p> : (
          <div className={performanceTableClass} role="region" aria-label="Recorded earnings table" tabIndex={0}>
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
