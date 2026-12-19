export const orderStatuses = {
  pending: "Pending",
  completed: "Paid",
  failed: "Failed",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export function orderQuery(search) {
  const page = Number(search.get("page"));
  const status = search.get("status");
  return {
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
    per_page: 15,
    status: Object.hasOwn(orderStatuses, status) ? status : undefined,
  };
}

export function orderQueryParams(page, status) {
  const params = new URLSearchParams();
  if (page > 1) params.set("page", String(page));
  if (status) params.set("status", status);
  return params;
}

export function formatOrderDate(value) {
  return value ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(value)) : "—";
}
