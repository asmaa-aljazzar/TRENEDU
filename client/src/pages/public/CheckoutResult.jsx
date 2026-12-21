import { useCallback } from "react";
import { useDispatch } from "react-redux";
import { Link, useSearchParams } from "react-router-dom";
import { checkoutOutcome, hasConfirmedEnrollment } from "../../features/payments/checkoutOutcome.js";
import { fetchOrderStatus } from "../../app/store/slices/paymentsSlice.js";
import { confirmOrderPayment } from "../../features/payments/paymentsApi.js";
import { dispatchPayment, formatAmount, getPaymentResource, usePaymentResource } from "../../features/payments/paymentView.js";
import { PaymentLoading, PaymentRequestError } from "../../features/payments/PaymentRequestState.jsx";
import styles from "../../features/payments/paymentStyles.js";

function VerifyOrder({ orderId, cancelled }) {
  const dispatch = useDispatch();
  const load = useCallback(async (signal) => {
    let order = await dispatchPayment(dispatch, fetchOrderStatus(orderId), signal);
    if (!cancelled && order.status === "pending") {
      order = await confirmOrderPayment(orderId, signal);
    }
    if (String(order.id) !== orderId) throw { status: 404 };

    let enrollment = null;
    if (order.status === "completed" && order.enrollment_id) {
      try {
        const { data } = await getPaymentResource(
          `/student/enrollments/${encodeURIComponent(order.enrollment_id)}`,
          signal,
        );
        enrollment = data;
      } catch (error) {
        if (![403, 404].includes(error.response?.status)) throw error;
      }
    }
    return { order, enrollment };
  }, [cancelled, dispatch, orderId]);
  const resource = usePaymentResource(load);
  if (resource.loading) return <PaymentLoading label="Checking payment and enrollment…" />;
  if (resource.error) return (
    <><h1>Payment status unavailable</h1>
      <PaymentRequestError resource={resource} retryLabel="Check again" />
      <Link className="button secondary" to="/student/payment-history">Payment history</Link>
    </>
  );

  const { order, enrollment } = resource.data;
  const { title, message } = checkoutOutcome(order, enrollment, cancelled);
  const confirmed = hasConfirmedEnrollment(order, enrollment);
  return (
    <>
      <h1>{title}</h1>
      <p role="status">{message}</p>
      <p>Order #{order.id} · {formatAmount(order.amount, order.currency)}</p>
      <div className={styles.actions}>
        {confirmed && (
          <>
            <Link className="button" to="/student/my-courses">My Courses</Link>
            <Link className="button secondary" to={`/student/browse/${encodeURIComponent(enrollment.course.slug)}`}>Open course</Link>
          </>
        )}
        {!confirmed && <button className="button secondary" onClick={resource.retry}>Check status</button>}
        <Link className="button secondary" to="/student/payment-history">Payment history</Link>
      </div>
    </>
  );
}

export default function CheckoutResult({ cancelled = false }) {
  const [search] = useSearchParams();
  const orderId = search.get("order_id");
  const valid = /^[1-9]\d*$/.test(orderId ?? "") && search.getAll("order_id").length === 1;
  return (
    <div className={styles.page}>
      <section className={`${styles.panel} ${styles.result}`}>
        {valid ? <VerifyOrder key={orderId} orderId={orderId} cancelled={cancelled} />
          : <>
            <h1>Invalid order reference</h1>
            <p role="alert">Open the return link from your checkout session.</p>
            <div className={styles.actions}>
              <Link className="button" to="/courses">Browse courses</Link>
              <Link className="button secondary" to="/student/payment-history">Payment history</Link>
            </div>
          </>}
      </section>
    </div>
  );
}
