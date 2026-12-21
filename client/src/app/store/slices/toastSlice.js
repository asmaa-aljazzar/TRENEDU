import { createSlice } from "@reduxjs/toolkit";

const toastSlice = createSlice({
    name: "toast",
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

export const { showToast, dismissToast, clearToasts } = toastSlice.actions;
export default toastSlice.reducer;
