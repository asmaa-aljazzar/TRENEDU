<?php

namespace App\Http\Controllers\Order;

use App\Http\Controllers\Controller;
use App\Http\Requests\Order\IndexOrderRequest;
use App\Http\Requests\Order\StartCheckoutRequest;
use App\Http\Resources\Order\OrderResource;
use App\Models\Course;
use App\Models\Order;
use App\Services\Order\StartCheckout;
use App\Services\Order\StripeOrderEvents;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class OrderController extends Controller
{
    public function checkout(StartCheckoutRequest $request, Course $course, StartCheckout $checkout): JsonResponse
    {
        [$order, $url, $created] = $checkout->start($course, $request->user());

        return (new OrderResource($order->load('enrollment')))
            ->additional(['checkout_url' => $url])->response()->setStatusCode($created ? 201 : 200)
            ->header('Location', route('student.orders.show', $order));
    }

    public function mine(IndexOrderRequest $request): AnonymousResourceCollection
    {
        return $this->listing($request, Order::query()->where('student_id', $request->user()->id));
    }

    public function forCourse(IndexOrderRequest $request, Course $course): AnonymousResourceCollection
    {
        return $this->listing($request, Order::query()->where('course_id', $course->id));
    }

    public function index(IndexOrderRequest $request): AnonymousResourceCollection
    {
        return $this->listing($request, Order::query());
    }

    public function showMine(Order $order): OrderResource
    {
        Gate::authorize('view', $order);

        return new OrderResource($order->load('enrollment'));
    }

    public function showForCourse(Course $course, Order $order): OrderResource
    {
        Gate::authorize('instructorHistory', [Order::class, $course]);

        return new OrderResource($order->load('enrollment'));
    }

    public function confirmMine(Order $order, StripeOrderEvents $stripe): OrderResource
    {
        Gate::authorize('view', $order);
        $stripe->confirmCheckout($order);

        return new OrderResource($order->refresh()->load('enrollment'));
    }

    public function show(Order $order): OrderResource
    {
        Gate::authorize('adminHistory', Order::class);

        return new OrderResource($order->load('enrollment'));
    }

    private function listing(IndexOrderRequest $request, Builder $orders): AnonymousResourceCollection
    {
        if ($request->validated('status') !== null) {
            $orders->where('status', $request->validated('status'));
        }

        return OrderResource::collection($orders->with('enrollment')->latest('id')
            ->paginate($request->integer('per_page', 15))->withQueryString());
    }
}
