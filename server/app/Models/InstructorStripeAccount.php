<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class InstructorStripeAccount extends Model
{
    protected $fillable = ['instructor_id', 'country', 'provisioning_key', 'stripe_account_id'];
}
