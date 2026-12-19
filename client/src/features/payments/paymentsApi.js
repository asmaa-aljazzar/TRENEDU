import api from "../../services/api.js";

const studentOrders = "/api/student/orders";
const adminOrders = "/api/admin/orders";
const headers = { Accept: "application/json" };

export async function createCheckout(courseId, signal) {
  const path = `/api/student/courses/${encodeURIComponent(courseId)}/checkout`;
  const { data } = await api.post(path, {}, { headers, signal });

  return { order: data.data, checkoutUrl: data.checkout_url };
}

export async function fetchOrderStatus(orderId, signal) {
  const { data } = await api.get(`${studentOrders}/${encodeURIComponent(orderId)}`, {
    headers,
    signal,
  });

  return data.data;
}

async function fetchOrderPage(path, { page, per_page, status } = {}, signal) {
  const { data } = await api.get(path, {
    headers,
    params: { page, per_page, status: status || undefined },
    signal,
  });

  return { data: data.data, links: data.links, meta: data.meta };
}

export function fetchStudentPaymentHistory(query, signal) {
  return fetchOrderPage(studentOrders, query, signal);
}

export function fetchAdminTransactions(query, signal) {
  return fetchOrderPage(adminOrders, query, signal);
}

export async function fetchAdminTransaction(orderId, signal) {
  const { data } = await api.get(`${adminOrders}/${encodeURIComponent(orderId)}`, {
    headers,
    signal,
  });

  return data.data;
}
