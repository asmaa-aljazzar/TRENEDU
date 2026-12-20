import Dropdown from "../../components/shared/Dropdown";
import { useCallback } from "react";
import { useDispatch } from "react-redux";
import { Link, useSearchParams } from "react-router-dom";
import { orderStatuses, orderQuery, orderQueryParams, formatOrderDate } from "./orderDisplay.js";
import { dispatchPayment, formatAmount, usePaymentResource } from "./paymentView.js";
import { PaymentLoading, PaymentRequestError } from "./PaymentRequestState.jsx";
import styles from "./Payments.module.css";

export default function OrderList({ title, listOrders, admin = false }) {
  const dispatch = useDispatch();
  const [search, setSearch] = useSearchParams();
  const { page, per_page, status } = orderQuery(search);
  const load = useCallback(
    (signal) => dispatchPayment(dispatch, listOrders({ page, per_page, status }), signal),
    [dispatch, listOrders, page, per_page, status],
  );
  const resource = usePaymentResource(load);
  const orders = resource.data?.data;
  const meta = resource.data?.meta;

  return (
    <section className={styles.page} aria-labelledby="order-list-title">
      <div className={styles.content}>
        <header className={styles.pageHeading}><h1 id="order-list-title">{title}</h1></header>
        <div className={`${styles.panel} ${styles.listPanel}`}>
          <div className={styles.filter}>
            <Dropdown label="Payment status" value={status ?? ""} onChange={value => setSearch(orderQueryParams(1, value))}>
              <option value="">All statuses</option>
              {Object.entries(orderStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </Dropdown>
          </div>
          {resource.loading && <PaymentLoading label="Loading orders…" variant="table" />}
          {resource.error && <PaymentRequestError resource={resource} />}
          {orders?.length === 0 && (
            <p role="status">{meta.current_page > meta.last_page ? "No orders on this page." : "No orders match this view."}</p>
          )}
          {orders?.length > 0 && (
            <div className={styles.tableScroll} tabIndex={0} role="region" aria-label={title}>
              <table className={styles.table}>
                <thead><tr>
                  <th scope="col">Order</th><th scope="col">Total</th><th scope="col">Status</th>
                  <th scope="col">Course</th><th scope="col">Date</th>
                  {admin && <th scope="col">Learner</th>}
                  {admin && <th scope="col">Provider reference</th>}
                </tr></thead>
                <tbody>{orders.map((order) => (
                  <tr key={order.id}>
                    <th scope="row">
                      {admin ? <Link className="button secondary" to={{ pathname: String(order.id), search: search.toString() }}>#{order.id}</Link> : `#${order.id}`}
                    </th>
                    <td>{formatAmount(order.amount, order.currency)} {order.currency}</td>
                    <td>{orderStatuses[order.status] ?? order.status}</td>
                    <td>#{order.course_id}</td>
                    <td>{formatOrderDate(order.created_at)}</td>
                    {admin && <td>#{order.student_id}</td>}
                    {admin && <td className={styles.reference}>{order.stripe_payment_intent_id ?? order.stripe_session_id ?? "—"}</td>}
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
          {meta && (meta.last_page > 1 || meta.current_page > 1) && (
            <nav className={styles.actions} aria-label="Payment pages">
              <button className="button secondary" disabled={meta.current_page <= 1}
                onClick={() => setSearch(orderQueryParams(Math.min(meta.current_page - 1, meta.last_page), status))}>
                {meta.current_page > meta.last_page ? "Last available page" : "Previous"}
              </button>
              <span>{meta.current_page <= meta.last_page ? `Page ${meta.current_page} of ${meta.last_page}` : "Page unavailable"}</span>
              <button className="button secondary" disabled={meta.current_page >= meta.last_page}
                onClick={() => setSearch(orderQueryParams(meta.current_page + 1, status))}>Next</button>
            </nav>
          )}
        </div>
      </div>
    </section>
  );
}
