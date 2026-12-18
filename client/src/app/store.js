import { configureStore } from "@reduxjs/toolkit";

export const store = configureStore({
  // Keep the store ready until features introduce their own reducers.
  reducer: (state = {}) => state,
});
