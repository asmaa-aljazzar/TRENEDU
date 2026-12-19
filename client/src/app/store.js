import { configureStore } from "@reduxjs/toolkit";
import instructorsReducer from "../features/instructors/instructorsSlice";
import uiReducer from "../features/ui/uiSlice";

export const store = configureStore({
  reducer: {
    instructors: instructorsReducer,
    ui: uiReducer,
  },
});
