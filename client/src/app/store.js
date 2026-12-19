import { configureStore } from "@reduxjs/toolkit";
import paymentsReducer, { resetPayments } from "../features/payments/paymentsSlice.js";
import instructorsReducer from "../features/instructors/instructorsSlice";
import uiReducer from "../features/ui/uiSlice";
import { subscribeToSessionChanges } from "../services/api.js";

export const store = configureStore({
  reducer: {
    payments: paymentsReducer,
    instructors: instructorsReducer,
    ui: uiReducer,
  },
});

const unsubscribe = subscribeToSessionChanges(() => store.dispatch(resetPayments()));
if (import.meta.hot) import.meta.hot.dispose(unsubscribe);
