<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Order extends Model
{
    use HasFactory;

    protected $fillable = [
        'student_id',
        'course_id',
        'amount',
        'currency',
        'commission_rate',
        'platform_fee',
        'instructor_earning',
        'stripe_session_id',
        'stripe_payment_intent_id',
        'status',
        'completed_at',
        'refunded_at',
    ];

    protected function casts(): array
    {
        return [
            'checkout_parameters' => 'array',
            'amount' => 'decimal:2',
            'commission_rate' => 'decimal:2',
            'platform_fee' => 'decimal:2',
            'instructor_earning' => 'decimal:2',
            'completed_at' => 'datetime',
            'refunded_at' => 'datetime',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id')->withTrashed();
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class)->withTrashed();
    }

    public function enrollment(): HasOne
    {
        return $this->hasOne(Enrollment::class);
    }
}
