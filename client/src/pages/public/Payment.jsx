import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useParams } from "react-router-dom";
import { isValidQuote, matchesQuote, stripeCheckoutUrl } from "../../features/payments/checkoutQuote.js";
import { createCheckout } from "../../app/store/slices/paymentsSlice.js";
import { formatAmount, getPaymentResource, paymentError, usePaymentResource } from "../../features/payments/paymentView.js";
import { PaymentLoading, PaymentRequestError } from "../../features/payments/PaymentRequestState.jsx";
import LoadingState from "../../components/shared/loading/LoadingState";
import { authApi, getSessionSignal } from "../../services/api.js";
import styles from "../../features/payments/paymentStyles.js";

async function findEnrollment(courseId, signal) {
  let page = 1;
  for (;;) {
    const { data, meta } = await getPaymentResource("/student/enrollments", signal, {
      page,
      per_page: 100,
    });
    const enrollment = data.find((item) => item.course_id === courseId);
    if (enrollment || page >= meta.last_page) return enrollment;
    page += 1;
  }
}

function loadCourse(slug, signal) {
  return getPaymentResource(`/courses/${encodeURIComponent(slug)}`, signal).then(({ data }) => data);
}

function Checkout({ slug, catalogPath }) {
  const dispatch = useDispatch();
  const checkoutPending = useSelector((state) => state.payments.checkout.status === "loading");
  const submitting = useRef(null);
  const [preparing, setPreparing] = useState(false);
  const [notice, setNotice] = useState(null);
  const [refreshed, setRefreshed] = useState(null);
  const load = useCallback(async (signal) => {
    const course = await loadCourse(slug, signal);
    const { data: user } = await getPaymentResource("/user", signal);
    const eligible = ["student", "instructor"].includes(user.role) && user.id !== course.instructor?.id;
    const enrollment = eligible ? await findEnrollment(course.id, signal) : null;
    return { course, user, eligible, enrollment };
  }, [slug]);
  const resource = usePaymentResource(load);
  const coursePath = `${catalogPath}/${encodeURIComponent(slug)}`;
  const course = refreshed && refreshed.source === resource.data ? refreshed.course : resource.data?.course;

  useEffect(() => () => {
    submitting.current?.controller.abort();
    submitting.current?.request?.abort();
    submitting.current = null;
  }, []);

  function retry() {
    setNotice(null);
    setRefreshed(null);
    resource.retry();
  }

  async function continueToStripe() {
    if (submitting.current || checkoutPending) return;
    const attempt = { controller: new AbortController() };
    submitting.current = attempt;
    setPreparing(true);
    setNotice(null);
    const signal = AbortSignal.any([attempt.controller.signal, getSessionSignal()]);
    try {
      const latest = await loadCourse(slug, signal);
      if (signal.aborted) return;
      if (latest.id !== course.id) {
        resource.retry();
        return;
      }
      setRefreshed({ source: resource.data, course: latest });
      if (!isValidQuote(latest) || latest.is_free) {
        setNotice({ error: "This course no longer has an eligible payment amount." });
        return;
      }
      if (latest.price !== course.price || latest.currency !== course.currency) {
        setNotice({ error: "The price changed. Review the updated total before continuing." });
        return;
      }

      await authApi.get("/sanctum/csrf-cookie", { signal });
      signal.throwIfAborted();
      attempt.request = dispatch(createCheckout(latest.id));
      const action = await attempt.request;
      if (signal.aborted || action.meta.condition) return;
      if (createCheckout.rejected.match(action)) {
        setNotice({ error: paymentError(action.error), status: action.error?.status });
        return;
      }
      const { order, checkoutUrl } = action.payload;
      const destination = stripeCheckoutUrl(checkoutUrl);
      if (order.course_id === latest.id && !matchesQuote(order, latest)) {
        setNotice({ error: "The payment amount changed. Refresh the quote and confirm the total before continuing." });
        return;
      }
      if (order.course_id !== latest.id || order.status !== "pending" || !destination) {
        setNotice({
          error: "The payment session does not match this order. Check your payment history or contact support.",
          status: 409,
        });
        return;
      }
      window.location.assign(destination);
    } catch (error) {
      if (!signal.aborted) setNotice({ error: paymentError(error), status: error.response?.status });
    } finally {
      if (submitting.current === attempt) {
        submitting.current = null;
        setPreparing(false);
      }
    }
  }

  if (resource.loading) return <PaymentLoading label="Checking course and enrollment…" />;
  if (resource.error) return (
    <div className={styles.panel}>
      <h1>Checkout</h1>
      {resource.status === 404 ? <p role="alert">This course is unavailable for checkout.</p>
        : <PaymentRequestError resource={{ ...resource, retry }} />}
      <Link className="button secondary" to={resource.status === 404 ? catalogPath : coursePath}>
        {resource.status === 404 ? "Browse courses" : "Back to course"}
      </Link>
    </div>
  );

  const { user, eligible, enrollment } = resource.data;
  const enrolled = ["active", "completed"].includes(enrollment?.status) && !enrollment.revoked_at;
  const requiresQuote = eligible && !enrolled && !course.is_free;
  const invalidQuote = requiresQuote && !isValidQuote(course);
  const purchasable = requiresQuote && !invalidQuote;

  return (
    <>
      <h1>{course.title}</h1>
      {requiresQuote && <p className={styles.muted}>Review your one-time purchase before continuing to Stripe.</p>}
      <div className={styles.columns}>
        <section className={`${styles.panel} ${styles.summary}`} aria-labelledby="order-summary">
          <h2 id="order-summary">Order summary</h2>
          <p>{course.title}</p>
          <p className={styles.total}>
            <span>Total</span>
            <strong>{course.is_free ? "Free" : isValidQuote(course) ? formatAmount(course.price, course.currency) : "Unavailable"}</strong>
          </p>
        </section>
        <section className={`${styles.panel} ${styles.billing}`} aria-labelledby="billing-heading">
          <h2 id="billing-heading">{requiresQuote ? "Billing information" : "Course access"}</h2>
          {requiresQuote && <>
            <dl className={styles.identity}>
              <dt>Full name</dt><dd>{user.name}</dd>
              <dt>Email address</dt><dd>{user.email}</dd>
            </dl>
            <p className={styles.muted}>Payment details are entered on the Stripe-hosted checkout page.</p>
          </>}
          {notice && (
            <PaymentRequestError resource={{ ...notice, retry }} retryLabel="Refresh quote" />
          )}
          {!eligible && <p role="alert">This account cannot purchase this course.</p>}
          {eligible && enrolled && <p>You already have access to this course.</p>}
          {eligible && course.is_free && !enrolled && <p>This course is free. Return to the course to enroll.</p>}
          {invalidQuote && (
            <p role="alert">This course has an unavailable payment quote.</p>
          )}
          <div className={styles.actions}>
            {purchasable && (
              <button className="button" disabled={preparing || checkoutPending} onClick={continueToStripe}>
                {preparing || checkoutPending ? "Preparing checkout…" : "Continue to Stripe"}
              </button>
            )}
            {invalidQuote && !notice && !preparing && (
              <button type="button" className="button secondary" onClick={retry}>Refresh quote</button>
            )}
            {notice?.status === 409 && <Link className="button secondary" to="/student/payment-history">Payment history</Link>}
            <Link className="button secondary" to={coursePath}>{enrolled ? "Open course" : "Back to course"}</Link>
          </div>
          {(preparing || checkoutPending) && <LoadingState label="Preparing checkout…" compact />}
        </section>
      </div>
    </>
  );
}

export default function Payment({ catalogPath = "/courses" }) {
  const { slug } = useParams();
  return <div className={styles.page}><div className={styles.content}><Checkout key={slug} slug={slug} catalogPath={catalogPath} /></div></div>;
}
