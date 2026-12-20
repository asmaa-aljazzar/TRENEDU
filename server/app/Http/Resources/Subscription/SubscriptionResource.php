<?php

namespace App\Http\Resources\Subscription;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SubscriptionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'plan' => $this->plan,
            'status' => $this->status,
            'is_premium' => $this->grantsPremium(),
            'starts_at' => $this->starts_at?->toISOString(),
            'current_period_ends_at' => $this->current_period_ends_at?->toISOString(),
            'paid_through_at' => $this->paid_through_at?->toISOString(),
            'ends_at' => $this->ends_at?->toISOString(),
            'cancel_at_period_end' => $this->cancel_at_period_end,
            'can_resume_checkout' => $this->status === 'pending' && $this->checkout_key !== null
                && $this->stripe_subscription_id === null,
            'has_billing_account' => $this->stripe_customer_id !== null,
            'created_at' => $this->created_at?->toISOString(),
            $this->mergeWhen($request->routeIs('admin.*'), fn () => [
                'instructor_id' => $this->instructor_id,
                'stripe_customer_id' => $this->stripe_customer_id,
                'stripe_subscription_id' => $this->stripe_subscription_id,
                'stripe_price_id' => $this->stripe_price_id,
                'stripe_session_id' => $this->stripe_session_id,
                'billing_alerts' => array_values($this->billing_alerts ?? []),
            ]),
        ];
    }
}
