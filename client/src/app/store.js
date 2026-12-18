import { configureStore } from "@reduxjs/toolkit";
import paymentsReducer from "../features/payments/paymentsSlice.js";

export const store = configureStore({
  reducer: { payments: paymentsReducer },
});
