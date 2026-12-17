<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\EmailRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Password;

class PasswordResetLinkController extends Controller
{
    public function store(EmailRequest $request): JsonResponse
    {
        Password::sendResetLink([...$request->validated(), 'status' => 'active']);

        return response()->json([
            'message' => 'If an active account exists for this email, a password reset link has been sent.',
        ]);
    }
}
