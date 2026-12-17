<?php

namespace App\Http\Resources\Subscription;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PremiumPlanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'plan' => $this->resource['plan'],
            'amount_minor' => $this->resource['amount_minor'],
            'currency' => $this->resource['currency'],
            'interval' => $this->resource['interval'],
        ];
    }
}
