<?php

namespace App\Http\Controllers\Subscription;

use App\Http\Controllers\Controller;
use App\Http\Requests\Subscription\IndexSubscriptionRequest;
use App\Http\Requests\Subscription\StartBillingPortalRequest;
use App\Http\Requests\Subscription\StartSubscriptionRequest;
use App\Http\Resources\Subscription\PremiumPlanResource;
use App\Http\Resources\Subscription\SubscriptionResource;
use App\Models\Subscription;
use App\Services\Subscription\InstructorBilling;
use App\Services\Subscription\StripeSubscriptionEvents;
use Closure;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;
use Stripe\Exception\ApiErrorException;

class SubscriptionController extends Controller
{
    public function plans(InstructorBilling $billing): AnonymousResourceCollection
    {
        Gate::authorize('bill', Subscription::class);

        return PremiumPlanResource::collection($this->stripe(fn () => $billing->plans()));
    }

    public function checkout(StartSubscriptionRequest $request, InstructorBilling $billing): JsonResponse
    {
        [$subscription, $url, $created] = $this->stripe(
            fn () => $billing->start($request->user(), $request->validated('plan'))
        );

        return (new SubscriptionResource($subscription))->additional(['checkout_url' => $url])
            ->response()->setStatusCode($created ? 201 : 200)
            ->header('Location', route('instructor.subscriptions.show', $subscription));
    }

    public function portal(StartBillingPortalRequest $request, InstructorBilling $billing): JsonResponse
    {
        $url = $this->stripe(fn () => $billing->portal($request->user()));

        return response()->json(['portal_url' => $url]);
    }

    public function mine(IndexSubscriptionRequest $request): AnonymousResourceCollection
    {
        return $this->listing($request, Subscription::query()->where('instructor_id', $request->user()->id));
    }

    public function index(IndexSubscriptionRequest $request): AnonymousResourceCollection
    {
        return $this->listing($request, Subscription::query());
    }

    public function showMine(Subscription $subscription): SubscriptionResource
    {
        Gate::authorize('view', $subscription);

        return new SubscriptionResource($subscription);
    }

    public function confirmMine(Subscription $subscription, StripeSubscriptionEvents $events): SubscriptionResource
    {
        Gate::authorize('view', $subscription);
        $this->stripe(fn () => $events->confirmLocalTestCheckout($subscription));

        return new SubscriptionResource($subscription->refresh());
    }

    public function show(Subscription $subscription): SubscriptionResource
    {
        Gate::authorize('audit', Subscription::class);

        return new SubscriptionResource($subscription);
    }

    private function listing(IndexSubscriptionRequest $request, Builder $subscriptions): AnonymousResourceCollection
    {
        if ($request->validated('status') !== null) {
            $subscriptions->where('status', $request->validated('status'));
        }
        if ($request->validated('has_billing_alerts') !== null) {
            $subscriptions->whereNull('billing_alerts', not: $request->boolean('has_billing_alerts'));
        }

        return SubscriptionResource::collection($subscriptions->latest('id')
            ->paginate($request->integer('per_page', 15))->withQueryString());
    }

    private function stripe(Closure $operation): mixed
    {
        try {
            return $operation();
        } catch (ApiErrorException $exception) {
            logger()->warning('Stripe Billing request failed.', ['stripe_request_id' => $exception->getRequestId()]);
            abort(503, 'Billing is temporarily unavailable. Try again.');
        }
    }
}
