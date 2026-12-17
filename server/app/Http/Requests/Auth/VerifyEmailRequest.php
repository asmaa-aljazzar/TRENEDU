<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Auth\EmailVerificationRequest;

class VerifyEmailRequest extends EmailVerificationRequest
{
    public function authorize(): bool
    {
        return $this->user()->requiresEmailVerification() && parent::authorize();
    }
}
