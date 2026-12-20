<?php

namespace App\Services\Order;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\InstructorSettlement;
use App\Models\Order;
use Illuminate\Support\Facades\DB;
use Stripe\Event;
use Stripe\StripeObject;

class StripeOrderEvents
{
    public function __construct(private StripeCheckout $stripe)
    {
    }

    public function confirmCheckout(Order $order): void
    {
        if ($order->status !== 'pending' || ! $order->stripe_session_id) {
            return;
        }

        $session = $this->stripe->retrieve($order->stripe_session_id);
        abort_unless($session->id === $order->stripe_session_id
            && ($session->metadata->trenedu_checkout ?? null) === $order->checkout_key,
            422, 'Checkout session does not match the order.');

        if ($session->status === 'complete' && $session->payment_status === 'paid') {
            $paymentId = $session->payment_intent;
            abort_unless(is_string($paymentId) && $paymentId !== '', 422, 'Checkout payment is missing.');
            $payment = $this->stripe->refundedPayment($paymentId);
            abort_unless($payment['checkout_key'] === $order->checkout_key
                && $payment['currency'] === strtolower($order->currency)
                && $payment['amount_received'] === $this->amountInCents($order),
                422, 'Payment does not match the order.');
            if ($payment['amount_refunded'] >= $this->amountInCents($order)) {
                return;
            }

            $this->checkout('checkout.session.completed', $session);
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
                if ($object->object === 'checkout.session') {
                    $this->checkout($event->type, $object);
                }
                break;
            case 'refund.created':
            case 'refund.updated':
                if ($object->object === 'refund' && $object->status === 'succeeded'
                    && is_string($object->payment_intent)) {
                    $this->refund($object->payment_intent);
                }
                break;
            case 'charge.dispute.created':
            case 'charge.dispute.updated':
            case 'charge.dispute.closed':
                if (($object->object ?? null) === 'dispute' && is_string($object->payment_intent ?? null)) {
                    $this->scheduleSettlementCheck($object->payment_intent);
                }
                break;
        }
    }

    private function checkout(string $event, StripeObject $session): void
    {
        $order = $this->findOrder($session->metadata->trenedu_checkout ?? null);
        if (! $order) {
            return;
        }

        DB::transaction(function () use ($order, $event, $session): void {
            $course = Course::withTrashed()->lockForUpdate()->findOrFail($order->course_id);
            $order = $course->orders()->lockForUpdate()->findOrFail($order->id);
            abort_unless($session->mode === 'payment'
                && $session->client_reference_id === (string) $order->id
                && is_string($session->id) && $session->id !== ''
                && ($order->stripe_session_id === null || $session->id === $order->stripe_session_id)
                && $session->currency === strtolower($order->currency)
                && $session->amount_total === $this->amountInCents($order), 422, 'Checkout session does not match the order.');

            $order->stripe_session_id = $session->id;

            if ($event === 'checkout.session.expired' || $event === 'checkout.session.async_payment_failed') {
                if ($order->status === 'pending') {
                    $order->status = $event === 'checkout.session.expired' ? 'cancelled' : 'failed';
                }
            } elseif ($session->payment_status === 'paid' && $session->status === 'complete') {
                $this->complete($course, $order, $session->payment_intent);
            }

            $order->save();
        });
    }

    private function complete(Course $course, Order $order, mixed $paymentId): void
    {
        abort_unless(
            is_string($paymentId) && $paymentId !== ''
            && ($order->stripe_payment_intent_id === null || $paymentId === $order->stripe_payment_intent_id),
            422,
            'Payment does not match the order.'
        );

        $order->stripe_payment_intent_id = $paymentId;
        $order->completed_at ??= now();
        if ($order->status === 'refunded' || $order->status === 'completed') {
            return;
        }

        $order->status = 'completed';
        $this->grantEnrollment($course, $order);
        if (($order->checkout_parameters['metadata']['trenedu_settlement'] ?? null) === 'enabled') {
            $release = now()->addHours(max(0, config('services.stripe.settlement_hold_hours')));
            InstructorSettlement::query()->firstOrCreate(['order_id' => $order->id], [
                'instructor_id' => $course->instructor_id, 'release_at' => $release, 'next_attempt_at' => $release,
            ]);
        }
    }

    private function grantEnrollment(Course $course, Order $order): void
    {
        $learner = $order->student;
        if (! $learner || $learner->trashed()
            || ($learner->requiresEmailVerification() && ! $learner->hasVerifiedEmail())
            || ! $learner->can('create', [Enrollment::class, $course])) {
            return;
        }

        $enrollment = $course->enrollments()->where('student_id', $learner->id)->lockForUpdate()->first();
        if (! $enrollment) {
            $course->enrollments()->create([
                'student_id' => $learner->id,
                'order_id' => $order->id,
                'status' => 'active',
                'enrolled_at' => now(),
            ]);

            return;
        }

        if ($enrollment->status === 'revoked' && $enrollment->revocation_reason === 'refund') {
            $enrollment->order_id = $order->id;
            $enrollment->status = $enrollment->completed_at === null ? 'active' : 'completed';
            $enrollment->revocation_reason = null;
            $enrollment->revoked_at = null;
            $enrollment->save();
        }
    }

    private function refund(string $paymentId): void
    {
        $payment = $this->stripe->refundedPayment($paymentId);
        $order = $this->findOrder($payment['checkout_key']);
        if (! $order) {
            return;
        }

        DB::transaction(function () use ($payment, $order, $paymentId): void {
            $course = Course::withTrashed()->lockForUpdate()->findOrFail($order->course_id);
            $order = $course->orders()->lockForUpdate()->findOrFail($order->id);
            abort_unless(
                $payment['currency'] === strtolower($order->currency)
                && $payment['amount_received'] === $this->amountInCents($order)
                && ($order->stripe_payment_intent_id === null || $paymentId === $order->stripe_payment_intent_id),
                422,
                'Refund does not match the order.'
            );

            $this->scheduleSettlementCheck($paymentId);
            if ($payment['amount_refunded'] < $this->amountInCents($order)) {
                return;
            }

            $order->stripe_payment_intent_id = $paymentId;
            $order->status = 'refunded';
            $order->refunded_at ??= now();
            $order->save();

            $enrollment = $order->enrollment()->lockForUpdate()->first();
            if ($enrollment && in_array($enrollment->status, ['active', 'completed'], true)
                && $enrollment->revoked_at === null) {
                $enrollment->status = 'revoked';
                $enrollment->revocation_reason = 'refund';
                $enrollment->revoked_at = now();
                $enrollment->save();
            }
        });
    }

    private function scheduleSettlementCheck(string $paymentId): void
    {
        InstructorSettlement::query()->whereHas('order', fn ($query) => $query->where('stripe_payment_intent_id', $paymentId))
            ->update(['next_attempt_at' => now()]);
    }

    private function findOrder(mixed $key): ?Order
    {
        return is_string($key) && $key !== '' ? Order::query()->where('checkout_key', $key)->first() : null;
    }

    private function amountInCents(Order $order): int
    {
        return (int) str_replace('.', '', $order->amount);
    }
}
