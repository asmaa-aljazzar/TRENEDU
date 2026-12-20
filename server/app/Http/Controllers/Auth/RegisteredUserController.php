<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Resources\Auth\UserResource;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

class RegisteredUserController extends Controller
{
    public function store(RegisterRequest $request): JsonResponse
    {
        $user = new User($request->safe()->only(['name', 'email', 'password', 'locale']));
        $user->role = 'student';
        $user->status = 'active';
        $user->save();
        $user->refresh();

        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        $verificationEmailSent = true;
        try {
            event(new Registered($user));
        } catch (TransportExceptionInterface $exception) {
            report($exception);
            $verificationEmailSent = false;
        }

        return (new UserResource($user))->additional([
            'message' => $verificationEmailSent
                ? 'Account created. Please verify your email address.'
                : 'Account created, but the verification email could not be sent. Please try again later.',
            'verification_email_sent' => $verificationEmailSent,
        ])->response()->setStatusCode(201);
    }
}
