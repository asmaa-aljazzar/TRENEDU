import OrderList from "../../features/payments/OrderList.jsx";
import { fetchStudentPaymentHistory } from "../../app/store/slices/paymentsSlice.js";

export default function StudentPaymentHistory() {
  return <OrderList title="Payment history" listOrders={fetchStudentPaymentHistory} />;
}
