<?php

namespace App\Services\Settlement;

use App\Models\InstructorStripeAccount;
use Stripe\Account;
use Stripe\Charge;
use Stripe\StripeClient;
use Stripe\Transfer;

class StripeConnect
{
    public function createAccount(InstructorStripeAccount $local): Account
    {
        return $this->withAccountAdvisory(fn () => $this->client()->accounts->create([
            'country' => $local->country,
            'controller' => ['stripe_dashboard' => ['type' => 'express'], 'fees' => ['payer' => 'application'],
                'losses' => ['payments' => 'application'], 'requirement_collection' => 'stripe'],
            'capabilities' => ['transfers' => ['requested' => true]],
            'metadata' => ['trenedu_provisioning_key' => $local->provisioning_key],
        ], ['idempotency_key' => 'trenedu-account-'.$local->provisioning_key]));
    }

    public function onboardingLink(string $account): string
    {
        $frontend = rtrim(config('app.frontend_url'), '/');

        return $this->withAccountAdvisory(fn () => $this->client()->accountLinks->create([
            'account' => $account, 'type' => 'account_onboarding',
            'refresh_url' => $frontend.'/instructor/payouts?onboarding=refresh',
            'return_url' => $frontend.'/instructor/payouts?onboarding=return',
        ])->url);
    }

    public function accountReady(string $account): bool
    {
        $remote = $this->withAccountAdvisory(fn () => $this->client()->accounts->retrieve($account));

        return $remote->payouts_enabled && ($remote->capabilities->transfers ?? null) === 'active';
    }

    public function payment(string $intent): array
    {
        $client = $this->client();
        $payment = $client->paymentIntents->retrieve($intent, ['expand' => ['latest_charge']]);
        $charge = $payment->latest_charge;
        if ($payment->status !== 'succeeded' || ! $charge instanceof Charge || ! $charge->paid || ! $charge->captured) {
            return [];
        }

        $refunded = 0;
        $inReview = false;
        if ($charge->amount_refunded > 0) {
            foreach ($client->refunds->all(['charge' => $charge->id])->autoPagingIterator() as $refund) {
                if ($refund->status === 'succeeded') {
                    $refunded += $refund->amount;
                }
                $inReview = $inReview || in_array($refund->status, ['pending', 'requires_action'], true);
            }
        }

        $lost = false;
        if ($charge->disputed) {
            $disputes = $client->disputes->all(['charge' => $charge->id]);
            foreach ($disputes->autoPagingIterator() as $dispute) {
                $lost = $lost || $dispute->status === 'lost';
                $inReview = $inReview || ! in_array($dispute->status, ['won', 'warning_closed', 'lost'], true);
            }
            $inReview = $inReview || $disputes->data === [];
        }

        return ['charge' => $charge->id, 'group' => $charge->transfer_group,
            'amount' => $charge->amount_captured, 'currency' => $charge->currency,
            'refunded' => $refunded, 'dispute' => $lost ? 'lost' : ($inReview ? 'open' : null)];
    }

    public function findTransfer(string $group): ?Transfer
    {
        return $this->client()->transfers->all(['transfer_group' => $group, 'limit' => 1])->data[0] ?? null;
    }

    public function transfer(array $parameters, string $key): Transfer
    {
        return $this->client()->transfers->create($parameters, ['idempotency_key' => $key]);
    }

    public function retrieveTransfer(string $id): Transfer
    {
        return $this->client()->transfers->retrieve($id);
    }

    public function reverse(string $id, int $amount, int $target): void
    {
        $this->client()->transfers->createReversal(
            $id,
            ['amount' => $amount],
            ['idempotency_key' => 'trenedu-reversal-'.$id.'-'.$target]
        );
    }

    private function client(): StripeClient
    {
        return new StripeClient(config('services.stripe.key'));
    }

    private function withAccountAdvisory(callable $request): mixed
    {
        // The SDK emits its Accounts v2 recommendation as a PHP warning before returning the response.
        $previous = set_error_handler(function (int $level, string $message, string $file, int $line) use (&$previous): bool {
            if ($level === E_USER_WARNING && basename($file) === 'ApiRequestor.php'
                && str_starts_with($message, 'We recommend building your integration using Accounts v2.')) {
                return true;
            }

            return $previous === null ? false : (bool) $previous($level, $message, $file, $line);
        });

        try {
            return $request();
        } finally {
            restore_error_handler();
        }
    }
}
