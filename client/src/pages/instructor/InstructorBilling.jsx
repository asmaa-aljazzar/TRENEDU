import { useSearchParams } from "react-router-dom";
import { Heading, MutationState, RequestState } from "../../components/shared/ui";
import { useResource } from "../../hooks/useApi";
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

  function startCheckout(plan) {
    return stripe.redirect("/instructor/subscriptions/checkout", { plan }, "https://checkout.stripe.com", data => data.checkout_url);
  }

  function openPortal() {
    return stripe.redirect("/instructor/subscriptions/portal", {}, "https://billing.stripe.com", data => data.portal_url);
  }

  return <>
    <Heading label="Instructor Studio" title="Billing" />
    <RequestState resource={subscriptions} loadingLabel="Loading subscription…">
      <section className="panel" aria-labelledby="subscription-heading">
        <h2 id="subscription-heading">Your subscription</h2>
        {checkout === "success" && !subscription?.is_premium && (
          <p role="status">Waiting for Stripe to confirm your payment. Check your subscription status in a moment.</p>
        )}
        {checkout === "cancelled" && subscription?.can_resume_checkout && (
          <p role="status">You left Checkout. Your session may still be open.</p>
        )}
        {subscription ? <>
          <p><strong>{planNames[subscription.plan] ?? subscription.plan}</strong> · {statusNames[subscription.status] ?? subscription.status}</p>
          <p>{subscription.is_premium ? "Premium access is active." : "Premium access is inactive."}</p>
          {subscription.paid_through_at && <p>Paid through {formatOrderDate(subscription.paid_through_at)}.</p>}
          {subscription.cancel_at_period_end && subscription.current_period_ends_at && (
            <p>Scheduled to end on {formatOrderDate(subscription.current_period_ends_at)}.</p>
          )}
        </> : <p>You have no Premium subscription.</p>}
        <div className="actions">
          {subscription?.can_resume_checkout && <button type="button" disabled={stripe.pending}
            onClick={() => startCheckout(subscription.plan)}>Resume Checkout</button>}
          {subscription?.has_billing_account && <button type="button" disabled={stripe.pending}
            onClick={openPortal}>Manage billing in Stripe</button>}
          <button type="button" className="secondary" disabled={stripe.pending}
            onClick={subscriptions.reload}>Check subscription status</button>
        </div>
      </section>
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
