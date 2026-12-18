import { createBrowserRouter } from "react-router-dom";
import App from "../App";
import Payment from "../pages/Payment";
import CheckoutResult from "../pages/CheckoutResult";
import StudentPaymentHistory from "../pages/StudentPaymentHistory";
import AdminTransactions from "../pages/AdminTransactions";
import AdminTransaction from "../pages/AdminTransaction";
import InstructorAnalytics from "../pages/InstructorAnalytics";

export const router = createBrowserRouter([
    {
        path: "/",
        element: <App />,
        children: [
            { path: "courses/:slug/checkout", element: <Payment /> },
            { path: "checkout/success", element: <CheckoutResult /> },
            { path: "checkout/cancel", element: <CheckoutResult cancelled /> },
            { path: "student/payment-history", element: <StudentPaymentHistory /> },
            { path: "admin/transactions", element: <AdminTransactions /> },
            { path: "admin/transactions/:orderId", element: <AdminTransaction /> },
            { path: "instructor/analytics", element: <InstructorAnalytics /> },
            {
                index: true,
                element: <h1>TRENEDU</h1>,
            },
        ],
    },
  {
        path: "*",
        element: <h1>404 — Page not found</h1>,
    },
]);
