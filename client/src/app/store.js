import { configureStore } from "@reduxjs/toolkit";
import instructorsReducer from "../features/instructors/instructorsSlice";

export const store = configureStore({
  reducer: { instructors: instructorsReducer },
});
