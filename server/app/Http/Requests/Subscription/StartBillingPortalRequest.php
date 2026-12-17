<?php

namespace App\Http\Requests\Subscription;

use App\Models\Subscription;
use Illuminate\Foundation\Http\FormRequest;

class StartBillingPortalRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('manage', Subscription::class);
    }

    public function rules(): array
    {
        return [
            'instructor_id' => ['missing'],
            'customer' => ['missing'],
            'stripe_customer_id' => ['missing'],
            'return_url' => ['missing'],
        ];
    }
}
