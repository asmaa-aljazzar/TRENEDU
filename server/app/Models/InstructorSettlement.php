<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InstructorSettlement extends Model
{
    protected $fillable = [
        'order_id', 'instructor_id', 'status', 'release_at', 'next_attempt_at', 'first_transfer_attempt_at',
        'transfer_amount', 'reversed_amount', 'stripe_transfer_id', 'source_charge_id', 'destination_account_id', 'reason',
    ];

    protected function casts(): array
    {
        return ['release_at' => 'datetime', 'next_attempt_at' => 'datetime', 'first_transfer_attempt_at' => 'datetime',
            'transfer_amount' => 'integer', 'reversed_amount' => 'integer'];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}
