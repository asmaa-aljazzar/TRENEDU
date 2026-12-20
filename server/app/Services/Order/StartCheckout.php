<?php

namespace App\Services\Order;

use App\Models\Course;
use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Stripe\Exception\ApiErrorException;

class StartCheckout
{
    public function __construct(private StripeCheckout $stripe)
    {
    }

    public function start(Course $course, User $learner): array
    {
        abort_unless(config('services.stripe.key') && config('services.stripe.webhook_secret'), 503, 'Stripe is not configured.');

        return $this->open($course, $learner, replaceStale: true);
    }

    private function open(Course $course, User $learner, bool $replaceStale): array
    {
        [$order, $created] = DB::transaction(function () use ($course, $learner): array {
            $course = Course::query()->lockForUpdate()->findOrFail($course->id);
            Gate::authorize('checkout', [Order::class, $course]);
            $this->checkAccess($course, $learner);

            $pending = $course->orders()->where('student_id', $learner->id)->where('status', 'pending')
                ->whereNotNull('checkout_key')->latest('id')->first();
            if ($pending) {
                return [$pending, false];
            }

            $amount = (int) str_replace('.', '', $course->price);
            abort_unless(
                $course->currency === 'USD' && $amount >= 50 && $amount <= 99999999,
                422,
                'Stripe Checkout requires a USD course price from $0.50 to $999,999.99.'
            );

            return [$this->reserve($course, $learner, $amount), true];
        });

        if (! $order->stripe_session_id) {
            abort_if(
                $order->created_at->lte(now()->subHours(23)),
                409,
                'This checkout is awaiting reconciliation. Contact support.'
            );
        }

        try {
            $session = $order->stripe_session_id
                ? $this->stripe->retrieve($order->stripe_session_id)
                : $this->stripe->create($order->checkout_parameters, $order->checkout_key);
        } catch (ApiErrorException $exception) {
            logger()->warning('Stripe Checkout request failed.', [
                'order_id' => $order->id,
                'stripe_request_id' => $exception->getRequestId(),
                'stripe_error_code' => $exception->getStripeCode(),
                'stripe_error_param' => $exception->getError()?->param,
            ]);
            abort(503, 'Checkout is temporarily unavailable. Try again.');
        }

        $order = DB::transaction(function () use ($order, $session): Order {
            $order = Order::query()->lockForUpdate()->findOrFail($order->id);
            abort_unless(
                is_string($session->id) && $session->id !== ''
                && ($order->stripe_session_id === null || $order->stripe_session_id === $session->id),
                502,
                'Stripe returned an unexpected checkout session.'
            );
            $order->stripe_session_id = $session->id;
            $order->save();

            return $order;
        });

        $current = Course::query()->findOrFail($order->course_id);
        $stale = $order->amount !== $current->price || $order->currency !== $current->currency;
        if ($replaceStale && ! $created && $stale && $order->status === 'pending' && $session->status === 'open') {
            try {
                $session = $this->stripe->expire($session->id, $order->checkout_key);
            } catch (ApiErrorException $exception) {
                logger()->warning('Stripe Checkout expiration failed.', [
                    'order_id' => $order->id,
                    'stripe_request_id' => $exception->getRequestId(),
                ]);
                abort(503, 'Checkout is temporarily unavailable. Try again.');
            }
            abort_unless($session->id === $order->stripe_session_id, 502, 'Stripe returned an unexpected checkout session.');
            abort_if($session->status === 'open', 503, 'Checkout is temporarily unavailable. Try again.');
        }

        if ($session->status === 'expired') {
            Order::query()->whereKey($order->id)->where('status', 'pending')->update(['status' => 'cancelled']);
            if ($replaceStale && $stale) {
                return $this->open($current, $learner, replaceStale: false);
            }
            abort(409, 'Checkout expired. Start a new checkout.');
        }
        abort_unless($order->status === 'pending' && $session->status === 'open' && is_string($session->url)
            && $session->url !== '', 409, 'Checkout is awaiting payment confirmation. Check your order history.');

        return [$order, $session->url, $created];
    }

    private function checkAccess(Course $course, User $learner): void
    {
        $enrollment = $course->enrollments()->where('student_id', $learner->id)->lockForUpdate()->first();
        if ($enrollment) {
            abort_unless(
                $enrollment->status === 'revoked' && $enrollment->revocation_reason === 'refund',
                409,
                'This course already has an enrollment. Check your enrollment or contact support.'
            );
        }

        $completed = $course->orders()->where('student_id', $learner->id)->where('status', 'completed')
            ->whereNotNull('completed_at')->whereNull('refunded_at')->exists();
        abort_if($completed, 409, 'You already have a paid order for this course.');
    }

    private function reserve(Course $course, User $learner, int $amount): Order
    {
        $key = (string) Str::uuid();
        $metadata = ['trenedu_checkout' => $key];
        $paymentIntent = [];
        $paymentMethods = [];
        if (config('services.stripe.connect_enabled')) {
            $metadata['trenedu_settlement'] = 'enabled';
            $paymentIntent['transfer_group'] = 'trenedu-settlement-'.$key;
            $paymentMethods['allowed_payment_method_types'] = ['card'];
        }
        $frontend = rtrim(config('app.frontend_url'), '/');
        $fee = intdiv($amount * 20 + 50, 100);
        $order = $course->orders()->create([
            'student_id' => $learner->id,
            'amount' => $course->price,
            'currency' => 'USD',
            'commission_rate' => '20.00',
            'platform_fee' => $this->decimal($fee),
            'instructor_earning' => $this->decimal($amount - $fee),
            'status' => 'pending',
        ]);

        $order->checkout_key = $key;
        $order->checkout_parameters = [
            'mode' => 'payment',
            'client_reference_id' => (string) $order->id,
            'integration_identifier' => 'trenedu-course-ymhrbwkn',
            'adaptive_pricing' => ['enabled' => false],
            'success_url' => $frontend.'/checkout/success?order_id='.$order->id,
            'cancel_url' => $frontend.'/checkout/cancel?order_id='.$order->id,
            'metadata' => $metadata,
            'payment_intent_data' => ['metadata' => $metadata, ...$paymentIntent],
            ...$paymentMethods,
            'line_items' => [[
                'quantity' => 1,
                'price_data' => [
                    'currency' => 'usd',
                    'unit_amount' => $amount,
                    'product_data' => ['name' => $course->title],
                ],
            ]],
        ];
        $order->save();

        return $order;
    }

    private function decimal(int $cents): string
    {
        return intdiv($cents, 100).'.'.str_pad((string) ($cents % 100), 2, '0', STR_PAD_LEFT);
    }
}
