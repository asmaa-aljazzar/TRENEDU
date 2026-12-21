import { configureStore } from "@reduxjs/toolkit";
import paymentsReducer, { resetPayments } from "./slices/paymentsSlice.js";
import instructorsReducer from "./slices/instructorsSlice.js";
import toastReducer from "./slices/toastSlice.js";
import { subscribeToSessionChanges } from "../../services/api.js";

export const store = configureStore({
  reducer: {
    payments: paymentsReducer,
    instructors: instructorsReducer,
    toast: toastReducer,
  },
});

const unsubscribe = subscribeToSessionChanges(() => store.dispatch(resetPayments()));
if (import.meta.hot) import.meta.hot.dispose(unsubscribe);
