import { useEffect, useRef } from "react";
import { useAsyncAction } from "../../hooks/useApi";
import { api, authApi, getSessionSignal } from "../../services/api";
import { stripeHostedUrl } from "./checkoutQuote";

export default function useStripeRedirect() {
  const mutation = useAsyncAction();
  const request = useRef(null);

  useEffect(() => () => request.current?.abort(), []);

  async function redirect(path, body, origin, selectUrl) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    const signal = AbortSignal.any([controller.signal, getSessionSignal()]);

    await mutation.run(async () => {
      try {
        await authApi.get("/sanctum/csrf-cookie", { signal });
        const { data } = await api.post(path, body, { signal });
        if (signal.aborted) return;
        const destination = stripeHostedUrl(selectUrl(data), origin);
        if (!destination) throw new Error("Stripe returned an invalid link. Try again.");
        window.location.assign(destination);
      } catch (error) {
        if (!signal.aborted) throw error;
      } finally {
        request.current = null;
      }
    });
  }

  return { ...mutation, redirect };
}
