<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\VerifyEmailRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;

class VerifyEmailController extends Controller
{
    public function __invoke(VerifyEmailRequest $request): JsonResponse|RedirectResponse
    {
        $request->fulfill();

        if ($request->expectsJson()) {
            return response()->json(['message' => 'Email verified successfully.']);
        }

        return redirect(rtrim(config('app.frontend_url'), '/').'/email-verified?verified=1');
    }
}
