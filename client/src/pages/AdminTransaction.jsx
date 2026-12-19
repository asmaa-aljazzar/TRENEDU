import { useCallback } from "react";
import { useDispatch } from "react-redux";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { formatOrderDate, orderStatuses } from "../features/payments/orderDisplay.js";
import { fetchAdminTransaction } from "../features/payments/paymentsSlice.js";
import { dispatchPayment, formatAmount, getPaymentResource, usePaymentResource } from "../features/payments/paymentView.js";
import styles from "../features/payments/Payments.module.css";

export default function AdminTransaction() {
  const { orderId } = useParams();
  const [search] = useSearchParams();
  const dispatch = useDispatch();
  const load = useCallback(async (signal) => {
    if (!/^[1-9]\d*$/.test(orderId)) throw { status: 404 };
    const { data: user } = await getPaymentResource("/api/user", signal);
    if (user.role !== "admin") throw { status: 403, message: "Only administrators can view this transaction." };
    return dispatchPayment(dispatch, fetchAdminTransaction(orderId), signal);
  }, [dispatch, orderId]);
  const resource = usePaymentResource(load);
  const order = resource.data;

  return (
    <main className={styles.page}><div className={styles.content}>
      <Link className={styles.secondary} to={{ pathname: "/admin/transactions", search: search.toString() }}>
        Back to transactions
      </Link>
      <section className={`${styles.panel} ${styles.listPanel}`}>
        <h1>Transaction #{orderId}</h1>
        {resource.loading && <p role="status">Loading transaction…</p>}
        {resource.error && <div><p role="alert">{resource.error}</p>
          <button className={styles.secondary} onClick={resource.retry}>Retry</button></div>}
        {order && (
          <dl className={styles.identity}>
            <dt>Course</dt><dd>#{order.course_id}</dd>
            <dt>Learner</dt><dd>#{order.student_id}</dd>
            <dt>Total</dt><dd>{formatAmount(order.amount, order.currency)} {order.currency}</dd>
            <dt>Status</dt><dd>{orderStatuses[order.status] ?? order.status}</dd>
            <dt>Created</dt><dd>{formatOrderDate(order.created_at)}</dd>
            <dt>Completed</dt><dd>{formatOrderDate(order.completed_at)}</dd>
            <dt>Refunded</dt><dd>{formatOrderDate(order.refunded_at)}</dd>
            <dt>Stripe Checkout session</dt><dd>{order.stripe_session_id ?? "—"}</dd>
            <dt>Stripe payment reference</dt><dd>{order.stripe_payment_intent_id ?? "—"}</dd>
          </dl>
        )}
      </section>
    </div></main>
  );
}
