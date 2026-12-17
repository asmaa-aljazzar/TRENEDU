<?php

namespace App\Http\Controllers\Billing;

use App\Http\Controllers\Controller;
use App\Services\Order\StripeOrderEvents;
use App\Services\Subscription\StripeSubscriptionEvents;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Stripe\Exception\ApiErrorException;
use Stripe\Exception\SignatureVerificationException;
use Stripe\Webhook;
use UnexpectedValueException;

class StripeWebhookController extends Controller
{
    public function __invoke(Request $request, StripeOrderEvents $orders, StripeSubscriptionEvents $subscriptions): Response
    {
        $secret = config('services.stripe.webhook_secret');
        abort_unless(is_string($secret) && $secret !== '', 503, 'Stripe webhook is not configured.');

        try {
            $event = Webhook::constructEvent($request->getContent(), $request->header('Stripe-Signature', ''), $secret);
        } catch (UnexpectedValueException | SignatureVerificationException) {
            abort(400, 'Invalid Stripe webhook.');
        }

        try {
            $orders->handle($event);
            $subscriptions->handle($event);
        } catch (ApiErrorException $exception) {
            logger()->warning('Stripe webhook lookup failed.', [
                'event_id' => $event->id,
                'stripe_request_id' => $exception->getRequestId(),
            ]);
            abort(503, 'Stripe lookup is temporarily unavailable.');
        }

        return response()->noContent();
    }
}
