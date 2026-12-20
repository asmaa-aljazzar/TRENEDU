import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { Heading, MutationState, RequestState } from "../../components/shared/ui";
import { useResource } from "../../hooks/useApi";
import api, { authApi } from "../../services/api";
import { formatOrderDate } from "../../features/payments/orderDisplay";
import { formatMinorAmount } from "../../features/payments/paymentView";
import useStripeRedirect from "../../features/payments/useStripeRedirect";

const planNames = { premium_monthly: "Premium Monthly", premium_yearly: "Premium Yearly" };
const statusNames = {
  pending: "Pending",
  active: "Active",
  past_due: "Past due",
  cancelled: "Cancelled",
  expired: "Expired",
};

export default function InstructorBilling() {
  const [search] = useSearchParams();
  const checkout = search.get("checkout");
  const subscriptions = useResource("/instructor/subscriptions?per_page=1");
  const subscription = subscriptions.data?.[0];
  const canChoosePlan = !subscription || ["cancelled", "expired"].includes(subscription.status);
  const plans = useResource(subscriptions.data && canChoosePlan ? "/instructor/subscription-plans" : null);
  const stripe = useStripeRedirect();
  const attempted = useRef(null);
  const id = subscription?.id;
  const pending = subscription?.status === "pending";
  const { reload } = subscriptions;
  const isPremium = subscription?.is_premium === true;

  useEffect(() => {
    if (checkout !== "success" || !pending || attempted.current === id) return;
    attempted.current = id;
    async function confirm() {
      try {
        await authApi.get("/sanctum/csrf-cookie");
        await api.post(`/instructor/subscriptions/${id}/confirm`);
        reload();
      } catch {
        // Stripe's webhook can still update the payment status.
      }
    }
    void confirm();
  }, [checkout, id, pending, reload]);

  useEffect(() => {
    if (checkout !== "success" || isPremium) return;
    const checks = [8000, 20000, 40000].map(delay => setTimeout(reload, delay));
    return () => checks.forEach(clearTimeout);
  }, [checkout, isPremium, reload]);

  function startCheckout(plan) {
    return stripe.redirect("/instructor/subscriptions/checkout", { plan }, "https://checkout.stripe.com", data => data.checkout_url);
  }

  function openPortal() {
    return stripe.redirect("/instructor/subscriptions/portal", {}, "https://billing.stripe.com", data => data.portal_url);
  }

  return <>
    <Heading label="Instructor Studio" title="Billing">
      <small role="status">
        {subscriptions.loading && "Checking subscription…"}
        {subscriptions.error && "Subscription status unavailable."}
        {subscriptions.data && (subscription
          ? <>
            {planNames[subscription.plan] ?? subscription.plan} · {isPremium
              ? "Active"
              : pending || (checkout === "success" && subscription.status === "active")
                ? "Awaiting payment confirmation"
                : subscription.status === "active" ? "Access inactive" : statusNames[subscription.status] ?? subscription.status}
            {isPremium && subscription.paid_through_at && ` · Paid through ${formatOrderDate(subscription.paid_through_at)}`}
            {subscription.cancel_at_period_end && subscription.current_period_ends_at
              && ` · Ends ${formatOrderDate(subscription.current_period_ends_at)}`}
          </>
          : "No Premium subscription.")}
      </small>
    </Heading>
    <section className="panel" aria-labelledby="premium-benefits">
      <h2 id="premium-benefits">Instructor Premium</h2>
      <ul>
        <li>20 AI quiz generations per calendar month</li>
        <li>Download course grades and student progress as CSV</li>
      </ul>
      <p>Monthly and yearly plans include the same features.</p>
    </section>
    <RequestState resource={subscriptions} loadingLabel="Loading subscription…">
      {(subscription?.can_resume_checkout || subscription?.has_billing_account) && (
        <div className="actions">
          {subscription?.can_resume_checkout && <button type="button" disabled={stripe.pending}
            onClick={() => startCheckout(subscription.plan)}>Resume Checkout</button>}
          {subscription?.has_billing_account && <button type="button" disabled={stripe.pending}
            onClick={openPortal}>Manage billing in Stripe</button>}
        </div>
      )}
      {canChoosePlan && <section className="panel" aria-labelledby="plans-heading">
        <h2 id="plans-heading">Premium plans</h2>
        <RequestState resource={plans} loadingLabel="Loading Premium plans…">
          {plans.data?.length ? <div className="cards">
            {plans.data.map(plan => <article key={plan.plan}>
              <h3>{planNames[plan.plan] ?? plan.plan}</h3>
              <p>{formatMinorAmount(plan.amount_minor, plan.currency)} {plan.currency} per {plan.interval}</p>
              <button type="button" disabled={stripe.pending} onClick={() => startCheckout(plan.plan)}>
                Choose {planNames[plan.plan] ?? plan.plan}
              </button>
            </article>)}
          </div> : <p>Premium plans are currently unavailable.</p>}
        </RequestState>
      </section>}
    </RequestState>
    <MutationState mutation={stripe} />
  </>;
}
