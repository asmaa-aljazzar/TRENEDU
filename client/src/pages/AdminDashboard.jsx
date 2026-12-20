import { Link } from "react-router-dom";
import { RequestState } from "../components/shared/ui";
import { useResource } from "../hooks/useApi";
import { formatAmount } from "../features/payments/paymentView";
import { formatOrderDate, orderStatuses } from "../features/payments/orderDisplay";
import styles from "../features/payments/Payments.module.css";

export default function AdminDashboard() {
  const dashboard = useResource("/admin/dashboard?order_limit=5");

  return <section className={styles.page} aria-labelledby="admin-dashboard-title">
    <div className={styles.content}>
      <h1 id="admin-dashboard-title">Admin dashboard</h1>
      <RequestState resource={dashboard} loadingVariant="dashboard" loadingLabel="Loading admin dashboard…">
        {dashboard.data && <DashboardSummary dashboard={dashboard.data} />}
      </RequestState>
    </div>
  </section>;
}

function DashboardSummary({ dashboard }) {
  const { totals, recent_orders: orders, platform_revenue: revenue } = dashboard;
  const metrics = [
    ["Users", totals.users.total],
    ["Courses", totals.courses.total],
    ["Enrollments", totals.enrollments.total],
    ["Orders", totals.orders.total],
  ];

  return <>
    <div className={styles.metrics}>
      {metrics.map(([label, total]) => <section className={styles.panel} key={label}>
        <h2>{label}</h2>
        <strong>{total}</strong>
      </section>)}
    </div>
    <section className={styles.panel} aria-labelledby="recent-transactions-title">
      <div className="spread">
        <h2 id="recent-transactions-title">Recent transactions</h2>
        <Link className="button secondary" to="/admin/transactions">View all transactions</Link>
      </div>
      {orders.length ? <div className={styles.tableScroll} tabIndex={0} role="region" aria-label="Recent transactions table">
        <table className={styles.table}>
          <thead><tr>
            <th scope="col">Order</th><th scope="col">Course</th><th scope="col">Date</th>
            <th scope="col">Total</th><th scope="col">Status</th>
          </tr></thead>
          <tbody>{orders.map((order) => <tr key={order.id}>
            <th scope="row"><Link className="button secondary" to={`/admin/transactions/${order.id}`}>#{order.id}</Link></th>
            <td>{order.course_title}{order.course_deleted && " (deleted)"}</td>
            <td>{formatOrderDate(order.created_at)}</td>
            <td>{formatAmount(order.amount, order.currency)} {order.currency}</td>
            <td>{orderStatuses[order.status] ?? order.status}</td>
          </tr>)}</tbody>
        </table>
      </div> : <p>No course orders yet.</p>}
    </section>
    <section className={`${styles.panel} ${styles.listPanel}`} aria-labelledby="course-revenue-title">
      <h2 id="course-revenue-title">Recorded course revenue</h2>
      {revenue.length ? <div className={styles.tableScroll} tabIndex={0} role="region" aria-label="Course revenue by currency">
        <table className={styles.table}>
          <thead><tr>
            <th scope="col">Currency</th><th scope="col">Paid orders</th><th scope="col">Gross sales</th>
            <th scope="col">Platform fees</th><th scope="col">Instructor earnings</th>
          </tr></thead>
          <tbody>{revenue.map((row) => <tr key={row.currency}>
            <th scope="row">{row.currency}</th><td>{row.paid_orders}</td>
            <td>{formatAmount(row.gross_sales, row.currency)}</td>
            <td>{formatAmount(row.platform_fees, row.currency)}</td>
            <td>{formatAmount(row.instructor_earnings, row.currency)}</td>
          </tr>)}</tbody>
        </table>
      </div> : <p>No paid course orders contribute to revenue yet.</p>}
    </section>
  </>;
}
