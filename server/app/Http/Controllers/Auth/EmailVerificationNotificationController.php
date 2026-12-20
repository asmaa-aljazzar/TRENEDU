<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

class EmailVerificationNotificationController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user->requiresEmailVerification() || $user->hasVerifiedEmail()) {
            return response()->json(['message' => 'Email verification is not required.']);
        }

        try {
            $user->sendEmailVerificationNotification();
        } catch (TransportExceptionInterface $exception) {
            report($exception);
            return response()->json([
                'code' => 'mail_unavailable',
                'message' => 'Verification email could not be sent right now. Please try again later.',
            ], 503);
        }

        return response()->json(['message' => 'Verification link sent.']);
    }
}
