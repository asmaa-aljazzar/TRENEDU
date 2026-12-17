<?php

use App\Http\Controllers\Auth\CurrentUserController;
use App\Http\Controllers\Billing\StripeWebhookController;
use Illuminate\Support\Facades\Route;
use Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful;

Route::post('stripe/webhook', StripeWebhookController::class)
    ->withoutMiddleware(EnsureFrontendRequestsAreStateful::class)->name('stripe.webhook');

require __DIR__.'/api/catalog.php';

Route::middleware(['auth:sanctum', 'active', 'verified'])->group(function () {
    Route::get('/user', CurrentUserController::class)->name('user.show');
    require __DIR__.'/api/admin.php';
    require __DIR__.'/api/instructor.php';
    require __DIR__.'/api/student.php';
});
