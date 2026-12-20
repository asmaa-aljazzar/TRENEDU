import { useEffect, useState, useSyncExternalStore } from "react";
import api, { getSessionSignal, subscribeToSessionChanges } from "../../services/api.js";

export function formatAmount(amount, currency) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amount);
}

const stripeZeroDecimalCurrencies = new Set([
  "BIF", "CLP", "DJF", "GNF", "JPY", "KMF", "KRW", "MGA", "PYG", "RWF", "VND", "VUV", "XAF", "XOF", "XPF",
]);

export function formatMinorAmount(amount, currency) {
  const decimals = stripeZeroDecimalCurrencies.has(currency) ? 0 : 2;
  return formatAmount(amount / 10 ** decimals, currency);
}

export function paymentError(error) {
  const status = error?.status ?? error?.response?.status;
  if (status === 401 || status === 419) return "Sign in again, then retry.";
  if (status === 403) {
    return error?.response?.data?.message ?? error?.message ?? "You cannot access this page.";
  }
  if (status === 404) return "This item is unavailable.";
  if (status === 409 || status === 422) {
    return error?.response?.data?.message ?? error?.message ?? "Review the order and try again.";
  }
  return "The request could not be completed. Please try again.";
}

export async function getPaymentResource(path, signal, params) {
  const { data } = await api.get(path, {
    signal,
    params,
    headers: { Accept: "application/json" },
  });
  return data;
}

export async function dispatchPayment(dispatch, action, signal) {
  signal.throwIfAborted();
  const request = dispatch(action);
  const abort = () => request.abort();
  signal.addEventListener("abort", abort, { once: true });
  try {
    return await request.unwrap();
  } finally {
    signal.removeEventListener("abort", abort);
  }
}

export function usePaymentResource(load) {
  const session = useSyncExternalStore(subscribeToSessionChanges, getSessionSignal);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, session]);
    load(signal).then(
      (data) => {
        if (!signal.aborted) setResult({ load, revision, session, data });
      },
      (error) => {
        if (!signal.aborted) setResult({
          load, revision, session,
          error: paymentError(error),
          status: error?.status ?? error?.response?.status,
        });
      },
    );
    return () => controller.abort();
  }, [load, revision, session]);

  const current = result?.load === load && result.revision === revision && result.session === session ? result : null;
  return { ...current, loading: !current, retry: () => setRevision((value) => value + 1) };
}
