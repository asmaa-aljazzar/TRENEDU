import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { RouterProvider } from "react-router-dom";
import { store } from "./app/store";
import { router } from "./app/router";
import { Toaster } from "sonner";
import ToastBridge from "./components/shared/toast/ToastBridge";
import "./index.css";
import ConfirmationProvider from "./components/shared/confirmation/ConfirmationProvider";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Provider store={store}>
      <ConfirmationProvider> {/* Can use confirm({ title: "Delete this ..."}) */}
        <RouterProvider router={router} />
      </ConfirmationProvider>

      <Toaster position="top-right" closeButton richColors />
      <ToastBridge />
    </Provider>
  </StrictMode>
);

// The toast bridge is a small component we write to connect our Redux toast list to Sonner.
