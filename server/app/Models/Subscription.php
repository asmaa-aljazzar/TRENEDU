<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Subscription extends Model
{
    use HasFactory;

    protected $fillable = [
        'instructor_id',
        'plan',
        'stripe_customer_id',
        'stripe_subscription_id',
        'stripe_price_id',
        'stripe_session_id',
        'status',
        'starts_at',
        'current_period_ends_at',
        'ends_at',
        'cancel_at_period_end',
    ];

    protected function casts(): array
    {
        return [
            'checkout_parameters' => 'array',
            'paid_through_at' => 'datetime',
            'billing_alerts' => 'array',
            'starts_at' => 'datetime',
            'current_period_ends_at' => 'datetime',
            'ends_at' => 'datetime',
            'cancel_at_period_end' => 'boolean',
        ];
    }

    public function grantsPremium(): bool
    {
        if ($this->status !== 'active' || ! $this->paid_through_at?->isFuture()
            || ($this->ends_at !== null && ! $this->ends_at->isFuture())) {
            return false;
        }

        return ! collect($this->billing_alerts)->contains(
            fn (array $alert) => $alert['type'] === 'full_refund' && $alert['invoice_id'] === $this->paid_invoice_id
        );
    }

    public function instructor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'instructor_id')->withTrashed();
    }
}
