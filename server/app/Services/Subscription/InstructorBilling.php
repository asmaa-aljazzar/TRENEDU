<?php

namespace App\Services\Subscription;

use App\Models\Subscription;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Stripe\Price;

class InstructorBilling
{
    public function __construct(private StripeBilling $stripe)
    {
    }

    public function plans(): array
    {
        $plans = [];
        foreach (config('services.stripe.premium_prices') as $plan => $priceId) {
            if (! $priceId) {
                continue;
            }

            $price = $this->price($plan, $priceId);
            $plans[] = [
                'plan' => $plan,
                'amount_minor' => $price->unit_amount,
                'currency' => strtoupper($price->currency),
                'interval' => $price->recurring->interval,
            ];
        }

        return $plans;
    }

    public function start(User $instructor, string $plan): array
    {
        abort_unless(config('services.stripe.key') && config('services.stripe.webhook_secret'), 503, 'Stripe is not configured.');

        [$subscription, $created] = DB::transaction(function () use ($instructor, $plan): array {
            $instructor = User::query()->lockForUpdate()->findOrFail($instructor->id);
            Gate::forUser($instructor)->authorize('bill', Subscription::class);
            $current = $instructor->subscriptions()->whereNotIn('status', ['cancelled', 'expired'])->latest('id')
                ->lockForUpdate()->first();

            if ($current) {
                abort_unless(
                    $current->status === 'pending' && $current->checkout_key && $current->plan === $plan
                    && $current->stripe_subscription_id === null,
                    409,
                    'You already have a subscription or a checkout in progress. Open the billing portal or finish checkout.'
                );

                return [$current, false];
            }

            $priceId = config('services.stripe.premium_prices.'.$plan);
            abort_unless(is_string($priceId) && $priceId !== '', 422, 'This premium plan is unavailable.');
            $this->price($plan, $priceId);

            return [$this->reserve($instructor, $plan, $priceId), true];
        });

        if (! $subscription->stripe_session_id) {
            abort_if($subscription->created_at->lte(now()->subHours(23)), 409, 'Checkout requires reconciliation. Contact support.');
        }

        $session = $subscription->stripe_session_id
            ? $this->stripe->checkoutSession($subscription->stripe_session_id)
            : $this->stripe->checkout($subscription->checkout_parameters, $subscription->checkout_key);

        $subscription = DB::transaction(function () use ($subscription, $session): Subscription {
            $subscription = Subscription::query()->lockForUpdate()->findOrFail($subscription->id);
            abort_unless(
                is_string($session->id) && $session->id !== ''
                && ($subscription->stripe_session_id === null || $subscription->stripe_session_id === $session->id),
                502,
                'Stripe returned an unexpected Checkout session.'
            );

            $subscription->stripe_session_id = $session->id;
            if ($session->status === 'expired' && $subscription->status === 'pending' && $subscription->stripe_subscription_id === null) {
                $subscription->status = 'expired';
                $subscription->ends_at = now();
            }
            $subscription->save();

            return $subscription;
        });

        abort_if($subscription->status === 'expired', 409, 'Checkout expired. Start a new checkout.');
        abort_unless(
            $subscription->status === 'pending' && $subscription->stripe_subscription_id === null
            && $session->status === 'open' && is_string($session->url) && $session->url !== '',
            409,
            'Checkout is awaiting billing confirmation. Check your subscription history.'
        );

        return [$subscription, $session->url, $created];
    }

    public function portal(User $instructor): string
    {
        $customer = $instructor->subscriptions()->whereNotNull('stripe_customer_id')
            ->latest('id')->value('stripe_customer_id');
        abort_unless($customer, 409, 'Complete subscription Checkout before opening the billing portal.');

        return $this->stripe->portal($customer, rtrim(config('app.frontend_url'), '/').'/instructor/billing');
    }

    private function price(string $plan, string $priceId): Price
    {
        $price = $this->stripe->price($priceId);
        $interval = $plan === 'premium_monthly' ? 'month' : 'year';

        abort_unless(
            $price->active && $price->type === 'recurring' && $price->billing_scheme === 'per_unit'
            && ($price->recurring->interval ?? null) === $interval
            && ($price->recurring->interval_count ?? null) === 1
            && ($price->recurring->usage_type ?? null) === 'licensed'
            && is_int($price->unit_amount) && $price->unit_amount > 0,
            503,
            'The configured Stripe price is not a valid premium plan.'
        );

        return $price;
    }

    private function reserve(User $instructor, string $plan, string $priceId): Subscription
    {
        $customer = $instructor->subscriptions()->whereNotNull('stripe_customer_id')
            ->latest('id')->value('stripe_customer_id');
        $subscription = $instructor->subscriptions()->create([
            'plan' => $plan,
            'status' => 'pending',
            'stripe_price_id' => $priceId,
            'stripe_customer_id' => $customer,
        ]);
        $key = (string) Str::uuid();
        $metadata = ['trenedu_subscription' => $key];
        $returnUrl = rtrim(config('app.frontend_url'), '/').'/instructor/billing';

        $subscription->checkout_key = $key;
        $subscription->checkout_parameters = [
            'mode' => 'subscription',
            'client_reference_id' => (string) $subscription->id,
            'integration_identifier' => 'trenedu-premium-rnakhvfd',
            'success_url' => $returnUrl.'?checkout=success',
            'cancel_url' => $returnUrl.'?checkout=cancelled',
            'line_items' => [['price' => $priceId, 'quantity' => 1]],
            'metadata' => $metadata,
            'subscription_data' => ['metadata' => $metadata],
        ];
        if ($customer) {
            $subscription->checkout_parameters = $subscription->checkout_parameters + ['customer' => $customer];
        }
        $subscription->save();

        return $subscription;
    }
}
