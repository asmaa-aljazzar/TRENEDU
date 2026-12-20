import assert from "node:assert/strict";
import test from "node:test";
import { AxiosError } from "axios";
import { createServer } from "vite";

const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, ws: false },
});
const { store } = await vite.ssrLoadModule("/src/app/store/index.js");
const { api, authApi, sessionRequest } = await vite.ssrLoadModule("/src/services/api.js");
const { fetchAdminTransactions, fetchOrderStatus, fetchStudentPaymentHistory } =
  await vite.ssrLoadModule("/src/app/store/slices/paymentsSlice.js");

const response = (config, data, status = 200) => ({ config, data, status, headers: {} });
const orders = (id) => ({ data: [{ id }], links: {}, meta: { total: 1 } });

function assertPaymentsReset() {
  for (const operation of Object.values(store.getState().payments)) {
    assert.deepEqual(operation, { status: "idle", data: null, error: null, requestId: null });
  }
}

try {
  await test("shared logout clears order data and aborts requests from the previous account", async () => {
    api.defaults.adapter = async (config) => response(config, orders(7));
    assert.deepEqual(await store.dispatch(fetchAdminTransactions({})).unwrap(), orders(7));

    let completePreviousRequest;
    const previousOrder = new Promise((resolve) => { completePreviousRequest = resolve; });
    let requestSignal;
    api.defaults.adapter = async (config) => {
      requestSignal = config.signal;
      await previousOrder;
      return response(config, { data: { id: 7 } });
    };
    const request = store.dispatch(fetchOrderStatus(7));
    assert.ok(requestSignal);
    assert.equal(store.getState().payments.orderStatus.status, "loading");
    authApi.defaults.adapter = async (config) => response(config, {}, 204);

    await authApi.post("/logout");
    assertPaymentsReset();
    assert.equal(requestSignal.aborted, true);
    assert.equal((await request).meta.aborted, true);

    await sessionRequest("login", {});
    api.defaults.adapter = async (config) => response(config, orders(9));
    await store.dispatch(fetchStudentPaymentHistory({})).unwrap();
    completePreviousRequest();
    assert.equal(store.getState().payments.orderStatus.data, null);
    assert.deepEqual(store.getState().payments.studentHistory.data, orders(9));
  });

  await test("logout clears an expired session and preserves an active session after a server error", async () => {
    api.defaults.adapter = async (config) => response(config, orders(7));
    await store.dispatch(fetchStudentPaymentHistory({})).unwrap();

    authApi.defaults.adapter = async (config) => {
      throw new AxiosError("Failed to log out", "ERR_BAD_RESPONSE", config, null, response(config, {}, 500));
    };
    await assert.rejects(sessionRequest("logout"));
    assert.deepEqual(store.getState().payments.studentHistory.data, orders(7));

    authApi.defaults.adapter = async (config) => {
      throw new AxiosError("Unauthenticated", "ERR_BAD_REQUEST", config, null, response(config, {}, 401));
    };
    await sessionRequest("logout");
    assertPaymentsReset();
  });
} finally {
  await vite.close();
}
