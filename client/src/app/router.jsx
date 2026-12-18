import { createBrowserRouter } from "react-router-dom";
import App from "../App";
import Payment from "../pages/Payment";
import CheckoutResult from "../pages/CheckoutResult";

export const router = createBrowserRouter([
    {
        path: "/",
        element: <App />,
        children: [
            { path: "courses/:slug/checkout", element: <Payment /> },
            { path: "checkout/success", element: <CheckoutResult /> },
            { path: "checkout/cancel", element: <CheckoutResult cancelled /> },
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
