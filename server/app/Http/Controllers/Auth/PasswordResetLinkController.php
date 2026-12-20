<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\EmailRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Password;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

class PasswordResetLinkController extends Controller
{
    public function store(EmailRequest $request): JsonResponse
    {
        try {
            Password::sendResetLink([...$request->validated(), 'status' => 'active']);
        } catch (TransportExceptionInterface $exception) {
            report($exception);
        }

        return response()->json([
            'message' => 'If an active account exists for this email, check your inbox for a password reset link. If it does not arrive, try again later.',
        ]);
    }
}
