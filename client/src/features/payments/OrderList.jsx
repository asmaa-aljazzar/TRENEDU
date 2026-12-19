import { useCallback } from "react";
import { useDispatch } from "react-redux";
import { Link, useSearchParams } from "react-router-dom";
import { orderStatuses, orderQuery, orderQueryParams, formatOrderDate } from "./orderDisplay.js";
import { dispatchPayment, formatAmount, getPaymentResource, usePaymentResource } from "./paymentView.js";
import styles from "./Payments.module.css";

export default function OrderList({ title, listOrders, admin = false }) {
  const dispatch = useDispatch();
  const [search, setSearch] = useSearchParams();
  const { page, per_page, status } = orderQuery(search);
  const load = useCallback(async (signal) => {
    if (!admin) {
      const { data: user } = await getPaymentResource("/user", signal);
      if (!["student", "instructor"].includes(user.role)) {
        throw { status: 403, message: "Your account does not have access to these orders." };
      }
    }
    return dispatchPayment(dispatch, listOrders({ page, per_page, status }), signal);
  }, [admin, dispatch, listOrders, page, per_page, status]);
  const resource = usePaymentResource(load);
  const orders = resource.data?.data;
  const meta = resource.data?.meta;

  return (
    <section className={styles.page} aria-labelledby="order-list-title">
      <div className={styles.content}>
        <h1 id="order-list-title">{title}</h1>
        <div className={`${styles.panel} ${styles.listPanel}`}>
          <label className={styles.filter}>
            Payment status
            <select value={status ?? ""} onChange={(event) => setSearch(orderQueryParams(1, event.target.value))}>
              <option value="">All statuses</option>
              {Object.entries(orderStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          {resource.loading && <p role="status">Loading orders…</p>}
          {resource.error && (
            <div><p role="alert">{resource.error}</p>
              <button className={styles.secondary} onClick={resource.retry}>Retry</button></div>
          )}
          {orders?.length === 0 && <p role="status">No orders match this view.</p>}
          {orders?.length > 0 && (
            <div className={styles.tableScroll} tabIndex={0} role="region" aria-label={title}>
              <table className={styles.table}>
                <thead><tr>
                  <th scope="col">Order</th><th scope="col">Course</th>
                  {admin && <th scope="col">Learner</th>}
                  <th scope="col">Date</th><th scope="col">Total</th><th scope="col">Status</th>
                  {admin && <th scope="col">Provider reference</th>}
                </tr></thead>
                <tbody>{orders.map((order) => (
                  <tr key={order.id}>
                    <th scope="row">
                      {admin ? <Link to={{ pathname: String(order.id), search: search.toString() }}>#{order.id}</Link> : `#${order.id}`}
                    </th>
                    <td>#{order.course_id}</td>
                    {admin && <td>#{order.student_id}</td>}
                    <td>{formatOrderDate(order.created_at)}</td>
                    <td>{formatAmount(order.amount, order.currency)} {order.currency}</td>
                    <td>{orderStatuses[order.status] ?? order.status}</td>
                    {admin && <td className={styles.reference}>{order.stripe_payment_intent_id ?? order.stripe_session_id ?? "—"}</td>}
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
          {meta && (meta.last_page > 1 || meta.current_page > 1) && (
            <nav className={styles.actions} aria-label="Payment pages">
              <button className={styles.secondary} disabled={meta.current_page <= 1}
                onClick={() => setSearch(orderQueryParams(meta.current_page - 1, status))}>Previous</button>
              <span>Page {meta.current_page} of {meta.last_page}</span>
              <button className={styles.secondary} disabled={meta.current_page >= meta.last_page}
                onClick={() => setSearch(orderQueryParams(meta.current_page + 1, status))}>Next</button>
            </nav>
          )}
        </div>
      </div>
    </section>
  );
}
