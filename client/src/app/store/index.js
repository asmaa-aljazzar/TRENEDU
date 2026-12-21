import { configureStore } from "@reduxjs/toolkit";
import paymentsReducer, { resetPayments } from "./slices/paymentsSlice.js";
import instructorsReducer from "./slices/instructorsSlice.js";
import uiReducer from "./slices/uiSlice.js";
import { subscribeToSessionChanges } from "../../services/api.js";

export const store = configureStore({
  reducer: {
    payments: paymentsReducer,
    instructors: instructorsReducer,
    ui: uiReducer,
  },
});

const unsubscribe = subscribeToSessionChanges(() => store.dispatch(resetPayments()));
if (import.meta.hot) import.meta.hot.dispose(unsubscribe);
