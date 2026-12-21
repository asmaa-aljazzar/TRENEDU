import OrderList from "../../features/payments/OrderList.jsx";
import { fetchAdminTransactions } from "../../app/store/slices/paymentsSlice.js";

export default function AdminTransactions() {
  return <OrderList title="Transactions" listOrders={fetchAdminTransactions} admin />;
}
