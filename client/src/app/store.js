import { configureStore } from "@reduxjs/toolkit";
import instructorsReducer from "../instructorsSlice";

export const store = configureStore({
  reducer: { instructors: instructorsReducer },
});
