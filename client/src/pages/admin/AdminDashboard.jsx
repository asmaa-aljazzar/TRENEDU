import PagedRecords from "../../components/shared/PagedRecords";
import { useState } from "react";
import { Link } from "react-router-dom";
import { RequestState } from "../../components/shared/ui";
import DashboardIcon from "../../components/student/StudentDashboard/DashboardIcon";
import { useResource } from "../../hooks/useApi";
import { formatAmount } from "../../features/payments/paymentView";
import { formatOrderDate, orderStatuses } from "../../features/payments/orderDisplay";
import styles from "../../features/payments/paymentStyles.js";
import admin from "./adminDashboardStyles.js";

const number = new Intl.NumberFormat("en");
const monthName = new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" });
const fullMonth = new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" });

export default function AdminDashboard() {
  const dashboard = useResource("/admin/dashboard?order_limit=50");

  return <section className={admin.dashboard} aria-labelledby="admin-dashboard-title">
    <header className={admin.hero}>
      <div className={admin.heroContent}>
        <p className={admin.kicker}><DashboardIcon name="focus" size={17} /> Admin dashboard</p>
        <h1 id="admin-dashboard-title">Platform Control Room</h1>
        <nav className={admin.heroActions} aria-label="Admin actions">
          <Link className="button secondary" to="/admin/course-approvals"><DashboardIcon name="check" /> Review courses</Link>
          <Link className={admin.heroLink} to="/admin/users">Manage users <DashboardIcon name="arrow" size={16} /></Link>
        </nav>
      </div>
      <div className={admin.shot} aria-hidden="true" />
    </header>
    <RequestState resource={dashboard} loadingVariant="dashboard" loadingLabel="Loading admin dashboard…">
      {dashboard.data && <DashboardSummary dashboard={dashboard.data} />}
    </RequestState>
  </section>;
}

function DashboardSummary({ dashboard }) {
  const { totals, analytics, recent_orders: orders, platform_revenue: revenue } = dashboard;
  const metrics = [
    ["Registered accounts", totals.users.total, "students", `${number.format(totals.users.by_status.active)} active`],
    ["Courses", totals.courses.total, "courses", `${number.format(totals.courses.by_status.published)} published`],
    ["Enrollments", totals.enrollments.total, "analytics", `${number.format(totals.enrollments.by_status.completed)} completed`],
    ["Orders", totals.orders.total, "payments", `${number.format(totals.orders.by_status.completed)} completed`],
  ];

  return <>
    <dl className={admin.metrics}>
      {metrics.map(([label, total, icon, detail]) => <div className={admin.metric} key={label}>
        <dt><span className={admin.icon}><DashboardIcon name={icon} /></span>{label}</dt>
        <dd><strong>{number.format(total)}</strong><span>{detail}</span></dd>
      </div>)}
    </dl>
    {analytics && <div className={admin.analytics}>
      <RegistrationChart months={analytics.registrations_by_month} />
      <RatingsChart ratings={analytics.course_ratings} />
    </div>}
    <section className={admin.panel} aria-labelledby="recent-transactions-title">
      <div className={admin.panelHeader}>
        <h2 id="recent-transactions-title">Recent transactions</h2>
        <Link className="button secondary" to="/admin/transactions">View all transactions</Link>
      </div>
      {orders.length ? <PagedRecords items={orders} pageSize={10}>{rows => <div className={styles.tableScroll} tabIndex={0} role="region" aria-label="Recent transactions table">
        <table className={styles.table}>
          <thead><tr>
            <th scope="col">Order</th><th scope="col">Course</th><th scope="col">Date</th>
            <th scope="col">Total</th><th scope="col">Status</th>
          </tr></thead>
          <tbody>{rows.map((order) => <tr key={order.id}>
            <th scope="row"><Link className="button secondary" to={`/admin/transactions/${order.id}`}>#{order.id}</Link></th>
            <td>{order.course_title}{order.course_deleted && " (deleted)"}</td>
            <td>{formatOrderDate(order.created_at)}</td>
            <td>{formatAmount(order.amount, order.currency)} {order.currency}</td>
            <td>{orderStatuses[order.status] ?? order.status}</td>
          </tr>)}</tbody>
        </table>
      </div>}</PagedRecords> : <p>No course orders yet.</p>}
    </section>
    <section className={admin.panel} aria-labelledby="course-revenue-title">
      <h2 id="course-revenue-title">Recorded course revenue</h2>
      {revenue.length ? <PagedRecords items={revenue} pageSize={10}>{rows => <div className={styles.tableScroll} tabIndex={0} role="region" aria-label="Course revenue by currency">
        <table className={styles.table}>
          <thead><tr>
            <th scope="col">Currency</th><th scope="col">Paid orders</th><th scope="col">Gross sales</th>
            <th scope="col">Platform fees</th><th scope="col">Instructor earnings</th>
          </tr></thead>
          <tbody>{rows.map((row) => <tr key={row.currency}>
            <th scope="row">{row.currency}</th><td>{row.paid_orders}</td>
            <td>{formatAmount(row.gross_sales, row.currency)}</td>
            <td>{formatAmount(row.platform_fees, row.currency)}</td>
            <td>{formatAmount(row.instructor_earnings, row.currency)}</td>
          </tr>)}</tbody>
        </table>
      </div>}</PagedRecords> : <p>No paid course orders contribute to revenue yet.</p>}
    </section>
  </>;
}

function RegistrationChart({ months }) {
  const [period, setPeriod] = useState(6);
  const visible = months.slice(-period);
  const peak = Math.max(1, ...visible.map(({ total }) => total));
  const registrations = visible.reduce((total, month) => total + month.total, 0);

  return <section className={admin.panel} aria-labelledby="registration-title">
    <div className={admin.panelHeader}>
      <div>
        <h2 id="registration-title">New registrations</h2>
        <p>Monthly account sign-ups · UTC</p>
      </div>
      <div className={admin.period} role="group" aria-label="Registration period">
        {[3, 6].map(months => <button type="button" key={months} aria-pressed={period === months}
          onClick={() => setPeriod(months)}>{months} months</button>)}
      </div>
    </div>
    <p className={admin.summary} aria-live="polite"><strong>{number.format(registrations)}</strong> sign-ups in this period</p>
    {registrations === 0 && <p className={admin.empty}>No new accounts in this period.</p>}
    <ol className={admin.registrationChart}>
      {visible.map(({ month, total }) => {
        const date = new Date(`${month}-01T00:00:00Z`);
        return <li key={month} aria-label={`${fullMonth.format(date)}: ${number.format(total)} sign-ups`}>
          <span className={admin.column} aria-hidden="true">
            <span className={admin.columnFill} style={{ "--bar-size": `${total / peak * 100}%` }} />
          </span>
          <strong>{number.format(total)}</strong>
          <span>{monthName.format(date)}</span>
        </li>;
      })}
    </ol>
  </section>;
}

function RatingsChart({ ratings }) {
  const distribution = [5, 4, 3, 2, 1].map(stars => [stars, ratings.by_stars[stars]]);
  const total = distribution.reduce((sum, [, count]) => sum + count, 0);
  const positive = ratings.by_stars[4] + ratings.by_stars[5];
  const score = total ? new Intl.NumberFormat("en", { style: "percent" }).format(positive / total) : null;

  return <section className={admin.panel} aria-labelledby="ratings-title">
    <h2 id="ratings-title">Course satisfaction</h2>
    <p>Visible ratings on published courses</p>
    {total ? <>
      <div className={admin.satisfaction}>
        <p><strong>{score}</strong><span>4–5 star ratings</span></p>
        <p><strong>{number.format(ratings.positive_reviewers)}</strong><span>Learners who gave 4–5 stars</span></p>
      </div>
      <ul className={admin.ratings} aria-label={`Star distribution for ${number.format(total)} ratings`}>
        {distribution.map(([stars, count]) => <li key={stars}>
          <span>{stars} <span aria-hidden="true">★</span><span className={admin.srOnly}>{stars === 1 ? " star" : " stars"}</span></span>
          <span className={admin.ratingTrack} aria-hidden="true">
            <span style={{ "--bar-size": `${count / total * 100}%` }} />
          </span>
          <strong>{number.format(count)}</strong>
        </li>)}
      </ul>
    </> : <p className={admin.empty}>No visible ratings on published courses yet.</p>}
  </section>;
}
