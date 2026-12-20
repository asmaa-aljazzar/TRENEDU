import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { RouterProvider } from "react-router-dom";
import { Toaster } from "sonner";
import { store } from "./app/store/index.js";
import { router } from "./app/router";
import ConfirmationProvider from "./components/shared/confirmation/ConfirmationProvider";
import ToastBridge from "./components/shared/toast/ToastBridge";
import "./styles/index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Provider store={store}>
      <ConfirmationProvider>
        <RouterProvider router={router} />
      </ConfirmationProvider>

      <Toaster position="top-right" closeButton richColors />
      <ToastBridge />
    </Provider>
  </StrictMode>
);
