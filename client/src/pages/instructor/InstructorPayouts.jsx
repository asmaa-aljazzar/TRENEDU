import { useSearchParams } from "react-router-dom";
import { Heading, MutationState, Pagination, RequestState } from "../../components/shared/ui";
import { useResource } from "../../hooks/useApi";
import { formatOrderDate, orderQuery } from "../../features/payments/orderDisplay";
import { formatAmount, formatMinorAmount } from "../../features/payments/paymentView";
import useStripeRedirect from "../../features/payments/useStripeRedirect";
import styles from "../../features/payments/Payments.module.css";

const statuses = {
  pending: "Pending",
  transferred: "Transferred",
  reversed: "Reversed",
  closed: "Closed",
  action_required: "Action required",
};

const reasons = {
  awaiting_payout_account: "Waiting for a ready payout account",
  payment_under_review: "Payment under review",
  stripe_retry: "Waiting for Stripe retry",
  no_earnings_remaining: "No earnings remaining",
  payment_mismatch: "Payment requires review",
  verify_transfer_before_releasing: "Transfer requires verification",
  transfer_mismatch: "Transfer requires review",
  balance_requires_review: "Balance requires review",
};

export default function InstructorPayouts() {
  const [search, setSearch] = useSearchParams();
  const onboarding = search.get("onboarding");
  const { page } = orderQuery(search);
  const account = useResource("/instructor/payout-account");
  const settlements = useResource(`/instructor/settlements?per_page=15&page=${page}`);
  const stripe = useStripeRedirect();

  function startOnboarding() {
    return stripe.redirect("/instructor/payout-account/onboarding", {}, "https://connect.stripe.com", data => data.data?.url);
  }

  function changePage(next) {
    setSearch(previous => {
      const updated = new URLSearchParams(previous);
      if (next === 1) updated.delete("page");
      else updated.set("page", String(next));
      return updated;
    });
  }

  return <>
    <Heading label="Instructor Studio" title="Payouts" />
    <section className="panel" aria-labelledby="payout-account-heading">
      <h2 id="payout-account-heading">Stripe payout account</h2>
      <RequestState resource={account} loadingLabel="Checking payout account…">
        {account.data && <>
          <p role="status">{!account.data.enabled ? "Stripe Connect is currently unavailable."
            : account.data.ready ? "Your Stripe account is ready to receive transfers."
            : account.data.connected ? "Your Stripe account still needs setup or verification."
            : "Connect a Stripe account to receive earnings from course sales."}</p>
          {onboarding === "refresh" && account.data.enabled && !account.data.ready && (
            <p>Your previous Stripe link expired or was already used. Get a new link to continue.</p>
          )}
          {onboarding === "return" && account.data.enabled && !account.data.ready && (
            <p>Stripe may still be reviewing your details. Check your status or continue setup.</p>
          )}
          <div className="actions">
            {account.data.enabled && !account.data.ready && <button type="button" disabled={stripe.pending} onClick={startOnboarding}>
              {onboarding === "refresh" ? "Get a new Stripe link" : account.data.connected ? "Continue Stripe setup" : "Connect with Stripe"}
            </button>}
            <button type="button" className="secondary" disabled={stripe.pending} onClick={account.reload}>Check account status</button>
          </div>
        </>}
      </RequestState>
      <MutationState mutation={stripe} />
    </section>
    <section className="panel" aria-labelledby="settlements-heading">
      <h2 id="settlements-heading">Transfers to Stripe</h2>
      <RequestState resource={settlements} loadingLabel="Loading transfers…" loadingVariant="table">
        {settlements.data?.length ? (
          <div className={styles.tableScroll} tabIndex={0} role="region" aria-labelledby="settlements-heading">
            <table className={styles.table}>
              <thead><tr>
                <th scope="col">Order</th><th scope="col">Status</th><th scope="col">Release date</th>
                <th scope="col">Recorded earnings</th><th scope="col">Transferred</th><th scope="col">Reversed</th>
              </tr></thead>
              <tbody>{settlements.data.map(row => <tr key={row.id}>
                <th scope="row">#{row.order_id}</th>
                <td>{statuses[row.status] ?? row.status}{row.reason && <><br />{reasons[row.reason] ?? row.reason}</>}</td>
                <td>{formatOrderDate(row.release_at)}</td>
                <td>{formatAmount(row.recorded_earning, row.currency)} {row.currency}</td>
                <td>{formatMinorAmount(row.transferred_minor, row.currency)} {row.currency}</td>
                <td>{formatMinorAmount(row.reversed_minor, row.currency)} {row.currency}</td>
              </tr>)}</tbody>
            </table>
          </div>
        ) : <p>{page > 1 ? "No transfers on this page." : "There are no course settlements yet."}</p>}
        {settlements.meta && page > settlements.meta.last_page
          ? <button type="button" className="secondary" onClick={() => changePage(settlements.meta.last_page)}>Last available page</button>
          : <Pagination page={page} pageCount={settlements.meta?.last_page ?? 1} setPage={changePage} />}
      </RequestState>
    </section>
  </>;
}
