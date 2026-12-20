<?php

namespace App\Services\Order;

use Stripe\Checkout\Session;
use Stripe\Exception\InvalidRequestException;
use Stripe\StripeClient;

class StripeCheckout
{
    public function create(array $parameters, string $key): Session
    {
        return $this->client()->checkout->sessions->create($parameters, ['idempotency_key' => $key]);
    }

    public function retrieve(string $sessionId): Session
    {
        return $this->client()->checkout->sessions->retrieve($sessionId);
    }

    public function expire(string $sessionId, string $key): Session
    {
        try {
            return $this->client()->checkout->sessions->expire($sessionId, [], ['idempotency_key' => 'expire-'.$key]);
        } catch (InvalidRequestException) {
            // Another request or a completed payment may have closed the session.
            return $this->retrieve($sessionId);
        }
    }

    public function refundedPayment(string $paymentId): array
    {
        $client = $this->client();
        $payment = $client->paymentIntents->retrieve($paymentId);
        $key = $payment->metadata->trenedu_checkout ?? null;
        if (! is_string($key) || $key === '') {
            return ['checkout_key' => null];
        }

        $refunds = $client->refunds->all(['payment_intent' => $paymentId, 'limit' => 100]);
        $total = 0;

        foreach ($refunds->autoPagingIterator() as $refund) {
            if ($refund->status === 'succeeded' && $refund->currency === $payment->currency) {
                $total += $refund->amount;
            }
        }

        return [
            'checkout_key' => $key,
            'currency' => $payment->currency,
            'amount_received' => $payment->amount_received,
            'amount_refunded' => $total,
        ];
    }

    private function client(): StripeClient
    {
        $key = config('services.stripe.key');
        abort_unless(is_string($key) && $key !== '', 503, 'Stripe is not configured.');

        return new StripeClient($key);
    }
}
