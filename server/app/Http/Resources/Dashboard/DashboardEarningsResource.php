<?php

namespace App\Http\Resources\Dashboard;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DashboardEarningsResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'currency' => $this->currency,
            'paid_orders' => (int) $this->paid_orders,
            'gross_sales' => $this->gross_sales,
            'platform_fees' => $this->platform_fees,
            'instructor_earnings' => $this->instructor_earnings,
        ];
    }
}
