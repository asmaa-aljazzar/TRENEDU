import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import * as paymentsApi from "../../../features/payments/paymentsApi.js";
import { getSessionSignal } from "../../../services/api.js";

function createPaymentThunk(operation, request, options) {
  return createAsyncThunk(
    `payments/${operation}`,
    async (arg, { signal, abort }) => {
      const session = getSessionSignal();
      const cancel = () => abort();
      session.addEventListener("abort", cancel, { once: true });
      try {
        return await request(arg, signal);
      } finally {
        session.removeEventListener("abort", cancel);
      }
    },
    {
      ...options,
      serializeError(error) {
        const status = error.response?.status ?? null;
        const message = error.response?.data?.message;

        return {
          status,
          message: status >= 400 && status < 500 && typeof message === "string"
            ? message
            : "The payment request could not be completed. Please try again.",
        };
      },
    },
  );
}

export const createCheckout = createPaymentThunk("createCheckout", paymentsApi.createCheckout, {
  condition: (_courseId, { getState }) => {
    const checkout = getState().payments?.checkout;
    return checkout !== undefined && checkout.status !== "loading";
  },
});

export const fetchOrderStatus = createPaymentThunk("fetchOrderStatus", paymentsApi.fetchOrderStatus);
export const fetchStudentPaymentHistory = createPaymentThunk(
  "fetchStudentPaymentHistory",
  paymentsApi.fetchStudentPaymentHistory,
);
export const fetchAdminTransactions = createPaymentThunk(
  "fetchAdminTransactions",
  paymentsApi.fetchAdminTransactions,
);
export const fetchAdminTransaction = createPaymentThunk(
  "fetchAdminTransaction",
  paymentsApi.fetchAdminTransaction,
);

const requests = {
  checkout: createCheckout,
  orderStatus: fetchOrderStatus,
  studentHistory: fetchStudentPaymentHistory,
  adminTransactions: fetchAdminTransactions,
  adminTransaction: fetchAdminTransaction,
};

const initialState = Object.fromEntries(
  Object.keys(requests).map((operation) => [
    operation,
    { status: "idle", data: null, error: null, requestId: null },
  ]),
);

const paymentsSlice = createSlice({
  name: "payments",
  initialState,
  reducers: {
    resetPayments: () => initialState,
  },
  extraReducers(builder) {
    for (const [operation, thunk] of Object.entries(requests)) {
      builder
        .addCase(thunk.pending, (state, action) => {
          state[operation] = {
            status: "loading",
            data: null,
            error: null,
            requestId: action.meta.requestId,
          };
        })
        .addCase(thunk.fulfilled, (state, action) => {
          const request = state[operation];
          if (request.requestId !== action.meta.requestId) return;

          request.status = "succeeded";
          request.data = action.payload;
          request.requestId = null;
        })
        .addCase(thunk.rejected, (state, action) => {
          const request = state[operation];
          if (request.requestId !== action.meta.requestId) return;

          request.status = action.meta.aborted ? "idle" : "failed";
          request.error = action.meta.aborted ? null : action.error;
          request.requestId = null;
        });
    }
  },
});

export const { resetPayments } = paymentsSlice.actions;
export default paymentsSlice.reducer;
