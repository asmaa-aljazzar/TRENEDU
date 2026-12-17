<?php

namespace App\Http\Requests\Subscription;

use App\Models\Subscription;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StartSubscriptionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('bill', Subscription::class);
    }

    public function rules(): array
    {
        return [
            'plan' => ['required', Rule::in(array_keys(config('services.stripe.premium_prices')))],
            'instructor_id' => ['missing'],
            'customer' => ['missing'],
            'stripe_customer_id' => ['missing'],
            'stripe_price_id' => ['missing'],
            'price_id' => ['missing'],
            'amount' => ['missing'],
            'currency' => ['missing'],
            'status' => ['missing'],
            'success_url' => ['missing'],
            'cancel_url' => ['missing'],
        ];
    }
}
