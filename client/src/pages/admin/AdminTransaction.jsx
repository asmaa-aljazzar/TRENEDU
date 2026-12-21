import { useCallback } from "react";
import { useDispatch } from "react-redux";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { formatOrderDate, orderStatuses } from "../../features/payments/orderDisplay.js";
import { fetchAdminTransaction } from "../../app/store/slices/paymentsSlice.js";
import { dispatchPayment, formatAmount, usePaymentResource } from "../../features/payments/paymentView.js";
import { PaymentLoading, PaymentRequestError } from "../../features/payments/PaymentRequestState.jsx";
import styles from "../../features/payments/paymentStyles.js";

export default function AdminTransaction() {
  const { orderId } = useParams();
  const [search] = useSearchParams();
  const dispatch = useDispatch();
  const load = useCallback(async (signal) => {
    if (!/^[1-9]\d*$/.test(orderId)) throw { status: 404 };
    return dispatchPayment(dispatch, fetchAdminTransaction(orderId), signal);
  }, [dispatch, orderId]);
  const resource = usePaymentResource(load);
  const order = resource.data;

  return (
    <section className={styles.page} aria-labelledby="transaction-title"><div className={styles.content}>
      <Link className="button secondary" to={{ pathname: "/admin/transactions", search: search.toString() }}>
        Back to transactions
      </Link>
      <section className={`${styles.panel} ${styles.listPanel}`}>
        <h1 id="transaction-title">Transaction #{orderId}</h1>
        {resource.loading && <PaymentLoading label="Loading transaction…" />}
        {resource.error && <PaymentRequestError resource={resource} />}
        {order && (
          <dl className={styles.transactionFields}>
            <div><dt>Course</dt><dd>#{order.course_id}</dd></div>
            <div><dt>Learner</dt><dd>#{order.student_id}</dd></div>
            <div><dt>Total</dt><dd>{formatAmount(order.amount, order.currency)} {order.currency}</dd></div>
            <div><dt>Status</dt><dd>{orderStatuses[order.status] ?? order.status}</dd></div>
            <div><dt>Created</dt><dd>{formatOrderDate(order.created_at)}</dd></div>
            <div><dt>Completed</dt><dd>{formatOrderDate(order.completed_at)}</dd></div>
            <div><dt>Refunded</dt><dd>{formatOrderDate(order.refunded_at)}</dd></div>
            <div><dt>Stripe Checkout session</dt><dd>{order.stripe_session_id ?? "—"}</dd></div>
            <div><dt>Stripe payment reference</dt><dd>{order.stripe_payment_intent_id ?? "—"}</dd></div>
          </dl>
        )}
      </section>
    </div></section>
  );
}
