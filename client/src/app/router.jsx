import { createBrowserRouter } from "react-router-dom";
import App from "../App";

export const router = createBrowserRouter([
    {
        path: "/",
        element: <App />,
        children: [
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
