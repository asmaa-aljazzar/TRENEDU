<?php

namespace App\Services\Subscription;

use Stripe\Checkout\Session;
use Stripe\Price;
use Stripe\StripeClient;
use Stripe\Subscription;

class StripeBilling
{
    public function price(string $id): Price
    {
        return $this->client()->prices->retrieve($id);
    }

    public function checkout(array $parameters, string $key): Session
    {
        return $this->client()->checkout->sessions->create($parameters, ['idempotency_key' => $key]);
    }

    public function checkoutSession(string $id): Session
    {
        return $this->client()->checkout->sessions->retrieve($id);
    }

    public function portal(string $customer, string $returnUrl): string
    {
        return $this->client()->billingPortal->sessions->create([
            'customer' => $customer,
            'return_url' => $returnUrl,
        ])->url;
    }

    public function subscription(string $id): Subscription
    {
        return $this->client()->subscriptions->retrieve($id, ['expand' => ['latest_invoice']]);
    }

    public function invoicesForPayment(string $paymentId): iterable
    {
        $client = $this->client();
        $payments = $client->invoicePayments->all([
            'payment' => ['type' => 'payment_intent', 'payment_intent' => $paymentId],
            'status' => 'paid',
            'limit' => 100,
        ]);

        foreach ($payments->autoPagingIterator() as $payment) {
            yield $client->invoices->retrieve($payment->invoice);
        }
    }

    public function paymentForCharge(string $chargeId): ?string
    {
        return $this->client()->charges->retrieve($chargeId)->payment_intent;
    }

    public function chargeFullyRefunded(string $chargeId): bool
    {
        $client = $this->client();
        $charge = $client->charges->retrieve($chargeId);
        if (! $charge->refunded || $charge->amount_captured <= 0) {
            return false;
        }

        $total = 0;
        foreach ($client->refunds->all(['charge' => $chargeId, 'limit' => 100])->autoPagingIterator() as $refund) {
            if ($refund->status === 'succeeded') {
                $total += $refund->amount;
            }
        }

        return $total >= $charge->amount_captured;
    }

    private function client(): StripeClient
    {
        $key = config('services.stripe.key');
        abort_unless(is_string($key) && $key !== '', 503, 'Stripe is not configured.');

        return new StripeClient($key);
    }
}
