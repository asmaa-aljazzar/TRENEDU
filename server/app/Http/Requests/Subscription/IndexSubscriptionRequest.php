<?php

namespace App\Http\Requests\Subscription;

use App\Models\Subscription;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IndexSubscriptionRequest extends FormRequest
{
    public function authorize(): bool
    {
        $ability = $this->routeIs('admin.*') ? 'audit' : 'manage';

        return $this->user()->can($ability, Subscription::class);
    }

    public function rules(): array
    {
        return [
            'status' => ['sometimes', 'required', Rule::in(['pending', 'trialing', 'active', 'past_due', 'cancelled', 'expired'])],
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
            'has_billing_alerts' => $this->routeIs('admin.*') ? ['sometimes', 'boolean'] : ['missing'],
        ];
    }
}
