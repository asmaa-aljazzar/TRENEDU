<?php

namespace App\Http\Controllers\Billing;

use App\Http\Controllers\Controller;
use App\Http\Resources\Settlement\InstructorSettlementResource;
use App\Models\InstructorSettlement;
use App\Models\InstructorStripeAccount;
use App\Services\Settlement\StripeConnect;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Stripe\Exception\ApiErrorException;

class InstructorSettlementController extends Controller
{
    public function status(Request $request, StripeConnect $stripe): JsonResponse
    {
        $id = InstructorStripeAccount::query()->where('instructor_id', $request->user()->id)->value('stripe_account_id');
        $enabled = $this->enabled();
        try {
            $ready = $enabled && $id && $stripe->accountReady($id);
        } catch (ApiErrorException $exception) {
            $this->logStripeError($exception);
            abort(503, 'Stripe Connect is temporarily unavailable.');
        }

        return response()->json(['data' => ['enabled' => $enabled, 'connected' => $id !== null, 'ready' => (bool) $ready]]);
    }

    public function onboarding(Request $request, StripeConnect $stripe): JsonResponse
    {
        abort_unless($this->enabled(), 503, 'Stripe Connect is not configured.');
        $country = strtoupper((string) config('services.stripe.connect_country'));
        abort_unless(preg_match('/^[A-Z]{2}$/D', $country), 503, 'Configure the Stripe connected account country.');

        $account = InstructorStripeAccount::query()->firstOrCreate(['instructor_id' => $request->user()->id], [
            'country' => $country, 'provisioning_key' => (string) Str::uuid(),
        ]);
        try {
            $id = DB::transaction(function () use ($account, $stripe): string {
                $locked = InstructorStripeAccount::query()->lockForUpdate()->findOrFail($account->id);
                if ($locked->stripe_account_id === null) {
                    abort_if($locked->created_at->lte(now()->subHours(23)), 409, 'Account provisioning requires reconciliation.');
                    $locked->update(['stripe_account_id' => $stripe->createAccount($locked)->id]);
                }

                return $locked->stripe_account_id;
            });

            return response()->json(['data' => ['url' => $stripe->onboardingLink($id)]]);
        } catch (ApiErrorException $exception) {
            $this->logStripeError($exception);
            abort(503, 'Stripe Connect is temporarily unavailable.');
        }
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate(['per_page' => ['sometimes', 'integer', 'between:1,50']]);
        $query = InstructorSettlement::query()->with('order:id,currency,instructor_earning');
        if ($request->routeIs('instructor.*')) {
            $query->where('instructor_id', $request->user()->id);
        }

        return InstructorSettlementResource::collection($query->latest('id')->paginate($request->integer('per_page', 15))->withQueryString());
    }

    private function enabled(): bool
    {
        return config('services.stripe.connect_enabled') && filled(config('services.stripe.key'));
    }

    private function logStripeError(ApiErrorException $exception): void
    {
        logger()->warning('Stripe Connect account request failed.', [
            'stripe_request_id' => $exception->getRequestId(),
            'stripe_error_code' => $exception->getStripeCode(),
            'stripe_error_param' => $exception->getError()?->param,
        ]);
    }
}
