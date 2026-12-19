import { useNavigate } from "react-router-dom";
import { MutationState } from "../components/shared/ui.jsx";
import OrderList from "../features/payments/OrderList.jsx";
import { fetchAdminTransactions } from "../features/payments/paymentsSlice.js";
import styles from "../features/payments/Payments.module.css";
import { useMutation, useResource } from "../hooks/useApi.js";
import { sessionRequest } from "../services/api.js";

export default function AdminTransactions() {
  const session = useResource("/user");
  const logout = useMutation();
  const navigate = useNavigate();

  async function signOut() {
    const done = await logout.run(async () => {
      await sessionRequest("sanctum/csrf-cookie");
      await sessionRequest("logout");
      return true;
    });
    if (done) navigate("/login", { replace: true });
  }

  const actions = session.data?.role === "admin" && (
    <div>
      <button type="button" className={styles.secondary} onClick={signOut} disabled={logout.pending}>Log out</button>
      <MutationState mutation={logout} />
    </div>
  );
  return <OrderList title="Transactions" listOrders={fetchAdminTransactions} admin actions={actions} />;
}
