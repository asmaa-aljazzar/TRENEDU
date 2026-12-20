<?php

namespace App\Services\Subscription;

use App\Models\Subscription;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Stripe\Event;
use Stripe\StripeObject;
use Stripe\Subscription as RemoteSubscription;

class StripeSubscriptionEvents
{
    public function __construct(private StripeBilling $stripe)
    {
    }

    public function confirmLocalTestCheckout(Subscription $local): void
    {
        if (! app()->environment('local')
            || ! preg_match('/^(sk|rk)_test_/', (string) config('services.stripe.key'))
            || $local->status !== 'pending'
            || ! str_starts_with((string) $local->stripe_session_id, 'cs_test_')) {
            return;
        }

        $session = $this->stripe->checkoutSession($local->stripe_session_id);
        if ($session->livemode === false && $session->mode === 'subscription'
            && $session->status === 'complete' && $session->payment_status === 'paid') {
            $this->checkout($session);
        }
    }

    public function handle(Event $event): void
    {
        $object = $event->data->object;

        switch ($event->type) {
            case 'checkout.session.completed':
            case 'checkout.session.async_payment_succeeded':
            case 'checkout.session.async_payment_failed':
            case 'checkout.session.expired':
                if ($object->mode === 'subscription') {
                    $this->checkout($object);
                }
                break;
            case 'customer.subscription.created':
            case 'customer.subscription.updated':
            case 'customer.subscription.deleted':
            case 'customer.subscription.paused':
            case 'customer.subscription.resumed':
                $key = $object->metadata->trenedu_subscription ?? null;
                $local = $this->findSubscription($object->id, $key);
                if ($local) {
                    $this->sync($local, $object->id);
                }
                break;
            case 'invoice.paid':
            case 'invoice.payment_failed':
                $subscriptionId = $this->invoiceSubscriptionId($object);
                if ($subscriptionId !== null) {
                    $this->syncInvoice($object, $subscriptionId);
                }
                break;
            case 'charge.refunded':
            case 'refund.updated':
            case 'charge.dispute.created':
            case 'radar.early_fraud_warning.created':
                $this->billingRisk($event->type, $object);
                break;
        }
    }

    private function checkout(StripeObject $session): void
    {
        $local = Subscription::query()->where('stripe_session_id', $session->id)->first()
            ?? $this->findSubscription($session->subscription, $session->metadata->trenedu_subscription ?? null);
        if (! $local) {
            return;
        }

        abort_unless($session->client_reference_id === (string) $local->id, 422, 'Checkout does not match the subscription.');

        if (is_string($session->subscription) && $session->subscription !== '') {
            $this->sync($local, $session->subscription, $session);

            return;
        }

        if ($session->status === 'expired') {
            DB::transaction(function () use ($local, $session): void {
                $local = Subscription::query()->lockForUpdate()->findOrFail($local->id);
                $this->checkSession($local, $session);
                if ($local->status === 'pending' && $local->stripe_subscription_id === null) {
                    $local->stripe_session_id = $session->id;
                    $local->status = 'expired';
                    $local->ends_at = now();
                    $local->save();
                }
            });
        }
    }

    private function syncInvoice(StripeObject $invoice, string $subscriptionId, ?array $alert = null): void
    {
        $key = $invoice->parent->subscription_details->metadata->trenedu_subscription ?? null;
        $local = $this->findSubscription($subscriptionId, $key);
        if (! $local && $alert !== null) {
            // Risk can arrive before Checkout or a lifecycle event binds the subscription ID.
            $remote = $this->stripe->subscription($subscriptionId);
            $local = $this->findSubscription($subscriptionId, $remote->metadata->trenedu_subscription ?? null);
        }

        if ($local) {
            $this->sync($local, $subscriptionId, alert: $alert, eventInvoice: $invoice);
        }
    }

    private function sync(
        Subscription $local,
        string $subscriptionId,
        ?StripeObject $session = null,
        ?array $alert = null,
        ?StripeObject $eventInvoice = null
    ): void {
        DB::transaction(function () use ($local, $subscriptionId, $session, $alert, $eventInvoice): void {
            $local = Subscription::query()->lockForUpdate()->findOrFail($local->id);

            // Read under the row lock so out-of-order deliveries cannot overwrite newer billing state.
            $remote = $this->stripe->subscription($subscriptionId);
            $this->checkSubscription($local, $remote, $subscriptionId);
            if ($session) {
                $this->checkSession($local, $session);
                abort_unless($session->customer === $remote->customer, 422, 'Checkout customer does not match.');
                $local->stripe_session_id = $session->id;
            }

            $local->stripe_customer_id = $remote->customer;
            $local->stripe_subscription_id = $remote->id;
            $local->status = match ($remote->status) {
                'active', 'trialing' => $remote->status,
                'past_due', 'unpaid', 'paused' => 'past_due',
                'canceled' => 'cancelled',
                'incomplete_expired' => 'expired',
                default => 'pending',
            };
            $local->starts_at = $this->timestamp($remote->start_date);
            $local->ends_at = $this->timestamp($remote->ended_at ?? $remote->cancel_at ?? null);

            $items = $remote->items->data ?? [];
            $item = count($items) === 1 && ($items[0]->price->id ?? null) === $local->stripe_price_id
                && $local->stripe_price_id !== null && ($items[0]->quantity ?? null) === 1 ? $items[0] : null;
            $local->current_period_ends_at = $this->timestamp($item?->current_period_end);
            // Portal cancellation can set an explicit timestamp while leaving Stripe's boolean false.
            $local->cancel_at_period_end = (bool) $remote->cancel_at_period_end
                || ($remote->status !== 'canceled' && isset($remote->cancel_at, $item->current_period_end)
                    && $remote->cancel_at === $item->current_period_end);
            if (! $item) {
                $local->paid_through_at = null;
                $local->paid_invoice_id = null;
            } elseif ($local->status === 'active') {
                $this->applyPaidInvoice($local, $remote->latest_invoice, $item);
                if ($eventInvoice !== null && $eventInvoice->id !== ($remote->latest_invoice->id ?? null)) {
                    $this->applyPaidInvoice($local, $eventInvoice, $item);
                }
            }

            if ($alert !== null) {
                $alerts = $local->billing_alerts ?? [];
                $alertKey = $alert['source_id'].'/'.$alert['invoice_id'];
                $existing = $alerts[$alertKey] ?? null;
                if ($existing === null || ($existing['type'] !== 'full_refund' && $alert['type'] === 'full_refund')) {
                    $alerts[$alertKey] = $alert;
                    $local->billing_alerts = $alerts;
                }
            }

            $local->save();
        });
    }

    private function applyPaidInvoice(Subscription $local, mixed $invoice, StripeObject $item): void
    {
        if (! $invoice instanceof StripeObject || $invoice->status !== 'paid'
            || $this->invoiceSubscriptionId($invoice) !== $local->stripe_subscription_id
            || $invoice->customer !== $local->stripe_customer_id) {
            return;
        }

        foreach ($invoice->lines->data ?? [] as $line) {
            $parent = $line->parent->subscription_item_details ?? null;
            if (($parent->subscription_item ?? null) !== $item->id || ($parent->proration ?? true)
                || ($line->pricing->price_details->price ?? null) !== $local->stripe_price_id) {
                continue;
            }

            $periodEnd = $this->timestamp($line->period->end ?? null);
            if ($periodEnd !== null && ($local->paid_through_at === null || $periodEnd->gte($local->paid_through_at))) {
                $local->paid_through_at = $periodEnd;
                $local->paid_invoice_id = $invoice->id;
            }
        }
    }

    private function billingRisk(string $event, StripeObject $object): void
    {
        if ($event === 'refund.updated' && $object->status !== 'succeeded') {
            return;
        }

        $isRefund = in_array($event, ['charge.refunded', 'refund.updated'], true);
        $charge = $event === 'charge.refunded' ? $object->id : ($object->charge ?? null);
        $payment = $object->payment_intent ?? null;
        if (! is_string($payment) && is_string($charge)) {
            $payment = $this->stripe->paymentForCharge($charge);
        }
        if (! is_string($payment) || ! is_string($charge)) {
            return;
        }

        $kind = match ($event) {
            'charge.dispute.created' => 'dispute',
            'radar.early_fraud_warning.created' => 'fraud_warning',
            default => 'refund',
        };
        $checkedRefund = false;
        foreach ($this->stripe->invoicesForPayment($payment) as $invoice) {
            $subscriptionId = $this->invoiceSubscriptionId($invoice);
            if ($subscriptionId === null) {
                continue;
            }
            if ($isRefund && ! $checkedRefund) {
                $kind = $this->stripe->chargeFullyRefunded($charge) ? 'full_refund' : 'refund';
                $checkedRefund = true;
            }

            $this->syncInvoice($invoice, $subscriptionId, [
                'type' => $kind,
                'source_id' => $isRefund ? $charge : $object->id,
                'invoice_id' => $invoice->id,
                'recorded_at' => now()->toISOString(),
            ]);
        }
    }

    private function checkSubscription(Subscription $local, RemoteSubscription $remote, string $id): void
    {
        abort_unless(
            $remote->id === $id && ($local->stripe_subscription_id === $id
                || ($local->stripe_subscription_id === null && $local->checkout_key !== null
                    && ($remote->metadata->trenedu_subscription ?? null) === $local->checkout_key))
            && is_string($remote->customer) && $remote->customer !== ''
            && ($local->stripe_customer_id === null || $local->stripe_customer_id === $remote->customer),
            422,
            'Stripe subscription does not match the billing record.'
        );
    }

    private function checkSession(Subscription $local, StripeObject $session): void
    {
        abort_unless(
            is_string($session->id) && $session->id !== ''
            && ($local->stripe_session_id === $session->id
                || ($local->stripe_session_id === null && $local->checkout_key !== null
                    && ($session->metadata->trenedu_subscription ?? null) === $local->checkout_key)),
            422,
            'Stripe Checkout session does not match the billing record.'
        );
    }

    private function findSubscription(mixed $id, mixed $key): ?Subscription
    {
        $local = is_string($id) && $id !== '' ? Subscription::query()->where('stripe_subscription_id', $id)->first() : null;

        return $local ?? (is_string($key) && $key !== '' ? Subscription::query()->where('checkout_key', $key)->first() : null);
    }

    private function invoiceSubscriptionId(StripeObject $invoice): ?string
    {
        $id = $invoice->parent->subscription_details->subscription ?? null;

        return ($invoice->parent->type ?? null) === 'subscription_details' && is_string($id) ? $id : null;
    }

    private function timestamp(mixed $value): ?CarbonImmutable
    {
        return is_int($value) && $value > 0 ? CarbonImmutable::createFromTimestampUTC($value) : null;
    }
}
