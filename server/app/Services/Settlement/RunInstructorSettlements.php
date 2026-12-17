<?php

namespace App\Services\Settlement;

use App\Models\Course;
use App\Models\InstructorSettlement;
use App\Models\InstructorStripeAccount;
use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Stripe\Exception\ApiErrorException;
use Stripe\Transfer;

class RunInstructorSettlements
{
    public function __construct(private StripeConnect $stripe)
    {
    }

    public function run(): bool
    {
        if (! config('services.stripe.connect_enabled') || ! filled(config('services.stripe.key'))) {
            return true;
        }

        $successful = true;
        $ids = InstructorSettlement::query()->where('next_attempt_at', '<=', now())
            ->orderBy('next_attempt_at')->orderBy('id')->limit(50)->pluck('id');
        foreach ($ids as $id) {
            try {
                if ($this->process($id, reserve: true)) {
                    $this->process($id, reserve: false);
                }
            } catch (ApiErrorException $exception) {
                InstructorSettlement::query()->whereKey($id)->where('next_attempt_at', '<=', now())
                    ->update(['reason' => 'stripe_retry', 'next_attempt_at' => now()->addMinutes(15)]);
                logger()->warning('Instructor settlement request failed.', [
                    'settlement_id' => $id, 'stripe_request_id' => $exception->getRequestId(),
                ]);
                $successful = false;
            }
        }

        return $successful;
    }

    private function process(int $id, bool $reserve): bool
    {
        return DB::transaction(function () use ($id, $reserve): bool {
            $settlement = InstructorSettlement::query()->findOrFail($id);
            // Match the payment webhook lock order: course, order, then settlement.
            $order = $settlement->order;
            Course::withTrashed()->lockForUpdate()->findOrFail($order->course_id);
            $order = Order::query()->lockForUpdate()->findOrFail($order->id);
            $settlement = InstructorSettlement::query()->lockForUpdate()->findOrFail($id);
            if ($settlement->next_attempt_at === null || $settlement->next_attempt_at->isFuture()) {
                return false;
            }

            if ($settlement->release_at->isFuture() && $settlement->first_transfer_attempt_at === null) {
                $settlement->update(['next_attempt_at' => $settlement->release_at]);

                return false;
            }

            $payment = $this->stripe->payment($order->stripe_payment_intent_id);
            $gross = $this->cents($order->amount);
            if ($gross <= 0 || ($payment && ($payment['amount'] !== $gross
                || $payment['currency'] !== strtolower($order->currency)
                || $payment['group'] !== 'trenedu-settlement-'.$order->checkout_key))) {
                $this->stop($settlement, 'payment_mismatch');

                return false;
            }
            if (! $payment || $payment['dispute'] === 'open') {
                $this->retry($settlement, 'payment_under_review');

                return false;
            }

            $share = $this->cents($order->instructor_earning);
            $refunded = min($gross, max(0, $payment['refunded']));
            $target = $order->status === 'refunded' || $payment['dispute'] === 'lost' ? 0 :
                intdiv($share * ($gross - $refunded) + intdiv($gross, 2), $gross);

            if ($settlement->first_transfer_attempt_at === null) {
                return $this->reserve($settlement, $target, $payment['charge']);
            }
            if ($reserve && $settlement->stripe_transfer_id === null) {
                return true;
            }

            $this->reconcileTransfer($settlement, $order, $target, $payment['charge']);

            return false;
        });
    }

    private function reserve(InstructorSettlement $settlement, int $target, string $charge): bool
    {
        if ($target === 0) {
            $settlement->update(['status' => 'closed', 'reason' => 'no_earnings_remaining', 'next_attempt_at' => null]);

            return false;
        }

        $instructor = User::query()->find($settlement->instructor_id);
        $account = InstructorStripeAccount::query()->where('instructor_id', $settlement->instructor_id)->value('stripe_account_id');
        if (! $instructor?->can('teach', Course::class) || ! $account || ! $this->stripe->accountReady($account)) {
            $this->retry($settlement, 'awaiting_payout_account');

            return false;
        }

        $settlement->update(['source_charge_id' => $charge, 'destination_account_id' => $account,
            'transfer_amount' => $target, 'first_transfer_attempt_at' => now(), 'reason' => null]);

        return true;
    }

    private function reconcileTransfer(InstructorSettlement $settlement, Order $order, int $target, string $charge): void
    {
        $group = 'trenedu-settlement-'.$order->checkout_key;
        $transfer = $settlement->stripe_transfer_id ? $this->stripe->retrieveTransfer($settlement->stripe_transfer_id) :
            $this->stripe->findTransfer($group);
        if (! $transfer) {
            if ($target !== $settlement->transfer_amount || $charge !== $settlement->source_charge_id
                || $settlement->first_transfer_attempt_at->lte(now()->subHours(23))) {
                $this->stop($settlement, 'verify_transfer_before_releasing');

                return;
            }
            $instructor = User::query()->find($settlement->instructor_id);
            if (! $instructor?->can('teach', Course::class) || ! $this->stripe->accountReady($settlement->destination_account_id)) {
                $this->retry($settlement, 'awaiting_payout_account');

                return;
            }
            $transfer = $this->stripe->transfer([
                'amount' => $settlement->transfer_amount, 'currency' => strtolower($order->currency),
                'source_transaction' => $settlement->source_charge_id, 'destination' => $settlement->destination_account_id,
                'transfer_group' => $group, 'metadata' => ['trenedu_order' => (string) $order->id],
            ], $group);
        }

        if (! $this->matches($transfer, $settlement, $order, $group)) {
            $this->stop($settlement, 'transfer_mismatch');

            return;
        }

        $reversed = (int) $transfer->amount_reversed;
        $required = max(0, $settlement->transfer_amount - $target);
        if ($required > $reversed) {
            $this->stripe->reverse($transfer->id, $required - $reversed, $required);
            $reversed = $required;
        }

        $settlement->update(['stripe_transfer_id' => $transfer->id, 'reversed_amount' => $reversed,
            'status' => $reversed === $settlement->transfer_amount ? 'reversed' : 'transferred',
            'reason' => $reversed > $required ? 'balance_requires_review' : null, 'next_attempt_at' => null]);
    }

    private function matches(Transfer $transfer, InstructorSettlement $settlement, Order $order, string $group): bool
    {
        return $transfer->transfer_group === $group && $transfer->destination === $settlement->destination_account_id
            && $transfer->source_transaction === $settlement->source_charge_id && $transfer->amount === $settlement->transfer_amount
            && $transfer->currency === strtolower($order->currency);
    }

    private function cents(string $amount): int
    {
        return (int) str_replace('.', '', $amount);
    }

    private function retry(InstructorSettlement $settlement, string $reason): void
    {
        $settlement->update(['reason' => $reason, 'next_attempt_at' => now()->addMinutes(15)]);
    }

    private function stop(InstructorSettlement $settlement, string $reason): void
    {
        $settlement->update(['status' => 'action_required', 'reason' => $reason, 'next_attempt_at' => null]);
    }
}
