import { Link, useLocation } from "react-router-dom";
import LoadingState from "../../components/shared/loading/LoadingState.jsx";
import styles from "./paymentStyles.js";

// Show payment errors with a spaced action row for retry and related navigation.
export function PaymentRequestError({ resource, retryLabel = "Try again", children }) {
  const { pathname, search } = useLocation();
  return (
    <div>
      <p className={styles.notice} role="alert">{resource.error}</p>
      <div className={styles.actions}>
        {resource.status === 401 || resource.status === 419
          ? <Link className="button secondary" to="/login" state={{ from: pathname + search }}>Log in</Link>
          : <button type="button" className="button secondary" onClick={resource.retry}>{retryLabel}</button>}
        {children}
      </div>
    </div>
  );
}

export function PaymentLoading({ label, variant }) {
  return <LoadingState label={label} variant={variant} />;
}
