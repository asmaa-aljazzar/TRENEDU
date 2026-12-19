import { Link, useLocation } from "react-router-dom";
import Skeleton from "../../components/shared/loading/Skeleton.jsx";
import styles from "./Payments.module.css";

export function PaymentRequestError({ resource, retryLabel = "Try again" }) {
  const { pathname, search } = useLocation();
  return (
    <div>
      <p className={styles.notice} role="alert">{resource.error}</p>
      {resource.status === 401 || resource.status === 419
        ? <Link className={styles.secondary} to="/login" state={{ from: pathname + search }}>Log in</Link>
        : <button type="button" className={styles.secondary} onClick={resource.retry}>{retryLabel}</button>}
    </div>
  );
}

export function PaymentLoading({ label }) {
  return (
    <div className={styles.loading}>
      <p role="status">{label}</p>
      <Skeleton width="min(100%, 18rem)" />
    </div>
  );
}
