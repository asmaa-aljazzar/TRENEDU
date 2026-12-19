import { configureStore } from "@reduxjs/toolkit";
import paymentsReducer from "../features/payments/paymentsSlice.js";
import instructorsReducer from "../features/instructors/instructorsSlice";
import uiReducer from "../features/ui/uiSlice";

export const store = configureStore({
  reducer: {
    payments: paymentsReducer,
    instructors: instructorsReducer,
    ui: uiReducer,
  },
});
