import { createSlice } from "@reduxjs/toolkit";

const uiSlice = createSlice({
    name: "ui",
    initialState: { toasts: [] },
    reducers: {
        showToast(state, action) {
            state.toasts.push(action.payload);
        },

        dismissToast(state, action) {
            const idToDismiss = action.payload;
            state.toasts = state.toasts.filter((toast) => toast.id !== idToDismiss);
        },

        clearToasts(state) {
            state.toasts = [];
        },
    },
});

export const { showToast, dismissToast, clearToasts } = uiSlice.actions;
export default uiSlice.reducer;