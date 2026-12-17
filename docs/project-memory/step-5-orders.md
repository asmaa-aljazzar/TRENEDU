# Course orders and Stripe Checkout

The [instructor subscriptions guide](step-5-subscriptions.md) lists the additional events handled by the shared Stripe webhook.

Checkout creates a local USD order, then sends the learner to a Stripe-hosted payment page. The signed webhook records payment and creates or restores the linked enrollment in one database transaction. The success and cancel redirects are display destinations for React. Stripe recommends webhook fulfillment for both immediate and delayed payments. [Stripe Checkout fulfillment](https://docs.stripe.com/checkout/fulfillment.md?ui=full-page)

## Commands and setup

Run from `server`. The SDK requirement and lock file are already in the project. Use `composer install` when setting up an existing checkout. The scaffold commands show where the implementation files came from.

```powershell
rtk proxy composer install
rtk proxy php artisan make:migration add_checkout_tracking
rtk proxy php artisan make:policy OrderPolicy --model=Order
rtk proxy php artisan make:request Order/StartCheckoutRequest
rtk proxy php artisan make:request Order/IndexOrderRequest
rtk proxy php artisan make:resource Order/OrderResource
rtk proxy php artisan make:controller Order/OrderController
rtk proxy php artisan make:controller Order/StripeWebhookController --invokable
rtk proxy php artisan make:test Order/CourseOrderTest
rtk proxy php artisan migrate
rtk proxy php artisan config:clear
rtk proxy php artisan route:list --path=orders
rtk proxy php artisan route:list --path=checkout
rtk proxy php artisan route:list --path=stripe/webhook
rtk proxy php artisan test --filter=CourseOrderTest
```

Use the PHP executable compatible with this checkout. The tested environment used PHP 8.4.15. The lock file pins `stripe/stripe-php` 23.1.0, which uses Stripe API version `2026-11-18.endive`. [Stripe PHP SDK](https://github.com/stripe/stripe-php)

For local testing, use a Stripe sandbox and set these in your local `server/.env`. Use a restricted key with Checkout Session write/read and Payment Intent and Refund read permissions. Use your deployment's secrets store for deployed credentials. [Stripe sandboxes](https://docs.stripe.com/sandboxes), [Stripe API keys](https://docs.stripe.com/keys)

```dotenv
STRIPE_KEY=
STRIPE_WEBHOOK_SECRET=
FRONTEND_URL=http://localhost:5173
```

Open a terminal for the web server and one for the Stripe event forwarder. Use the signing secret printed by this listener for `STRIPE_WEBHOOK_SECRET`. Run config clear again after changing it. For a deployed endpoint, register the same event types as snapshot events in Stripe and use that endpoint's own signing secret. [Stripe webhooks and local forwarding](https://docs.stripe.com/webhooks)

```powershell
rtk proxy php artisan serve --host=localhost --port=8000
rtk proxy stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed,checkout.session.expired,refund.created,refund.updated --forward-to http://localhost:8000/api/stripe/webhook
```

## Files

| File under `server` | Purpose |
| --- | --- |
| `database/migrations/2026_12_17_000015_add_checkout_tracking.php` | Adds stable checkout keys and request snapshots, and distinguishes refund and admin revocation. |
| `app/Models/Order.php` | Casts the stored Checkout request to an array. |
| `app/Policies/OrderPolicy.php` | Authorizes purchasing, private learner history, course-owner order reads and admin reads. |
| `app/Http/Requests/Order/StartCheckoutRequest.php` | Authorizes Checkout and rejects client prices, identities, status and redirect URLs. |
| `app/Http/Requests/Order/IndexOrderRequest.php` | Validates pagination and status filters, and authorizes the requested list. |
| `app/Http/Resources/Order/OrderResource.php` | Formats order information for each role. |
| `app/Http/Controllers/Order/OrderController.php` | Starts Checkout and serves read endpoints. |
| `app/Http/Controllers/Order/StripeWebhookController.php` | Checks Stripe's signature against the raw request body. |
| `app/Services/Order/StartCheckout.php` | Reserves and resumes orders and sets the price, commission and redirects on the server. |
| `app/Services/Order/StripeCheckout.php` | Calls Stripe's SDK for Checkout and refund confirmation. |
| `app/Services/Order/StripeOrderEvents.php` | Applies verified payment, expiration, failure and full-refund events. |
| `app/Http/Controllers/Enrollment/EnrollmentController.php` | Records admin revocation separately from refund revocation. |
| `routes/api.php` and `routes/api/{student,instructor,admin}.php` | Register webhook and role routes. |
| `config/services.php`, `.env.example`, `composer.json`, `composer.lock` | Local configuration and locked dependency. |
| `tests/Feature/Order/CourseOrderTest.php` | Exercises Checkout, signed events, refunds and authorization. |

## Checkout and enrollment rules

- A verified active student or an active instructor buying another instructor's course uses the learner routes. Checkout accepts published USD courses priced from $0.50 to $999,999.99. Free courses use the existing enrollment endpoint.
- A new order snapshots the listed price and the existing 20% platform commission. The split is an accounting record before processing fees. Stripe charges the platform account. Instructor payouts, Stripe Connect, and tax are outside this step.
- Starting Checkout again reuses the pending order. If the first Stripe request times out, the retry uses the saved parameters and the same Stripe idempotency key. When no session ID has been recovered after 23 hours, the API blocks automatic creation and asks for support, avoiding a duplicate Stripe session after the key retention window. Find the order's `client_reference_id` and saved `checkout_key` when investigating in Stripe. [Stripe idempotent requests](https://docs.stripe.com/api/idempotent_requests)
- An immediate or delayed success can fulfill only a paid session with the matching amount, currency, session and order reference. While payment is unpaid, the order stays pending. Expiration sets `cancelled` and asynchronous payment failure sets `failed`. Returning through the cancel URL leaves the session open until it expires or is used.
- A paid order and its eligible enrollment commit together. If the course has been unpublished or deleted, the learner is ineligible, or an admin already revoked access, the payment is recorded with no new access. Staff can inspect completed orders with a null enrollment link and reconcile them. The existing paid enrollment endpoint can claim a qualifying order once eligibility permits.
- A full confirmed refund, including multiple successful partial refunds that add up to the original charge, marks the order refunded and revokes only access granted by that order. Partial refunds below the charge total retain access. The learner can repurchase after automatic refund revocation. A successful repurchase reuses the enrollment and its progress. Admin revocations require admin action. Refunds are initiated in Stripe, and disputes require staff handling.

## Routes

| Method | URL | Success |
| --- | --- | --- |
| POST | `/api/student/courses/{course}/checkout` | Start Checkout, `201` for a new order or `200` for an existing one |
| GET | `/api/student/orders` | Own paginated orders, `200` |
| GET | `/api/student/orders/{order}` | Own order detail, `200` |
| GET | `/api/instructor/courses/{course}/orders` | Orders for an owned course, `200` |
| GET | `/api/instructor/courses/{course}/orders/{order}` | Scoped order detail, `200` |
| GET | `/api/admin/orders` | All paginated orders, `200` |
| GET | `/api/admin/orders/{order}` | Order detail with Stripe identifiers, `200` |
| POST | `/api/stripe/webhook` | Stripe-signed snapshot event, `204` |

## API testing examples

Use `http://localhost:8000` and a published USD course with a price of 24.99. For user endpoints, initialize the [Sanctum session](step-4-authentication.md) with `GET /sanctum/csrf-cookie` and `POST /login`, and keep cookies enabled. Send `Accept: application/json` and `Origin: http://localhost:5173`. For Checkout send `Content-Type: application/json` and `X-XSRF-TOKEN` with the URL-decoded CSRF cookie. Sign in separately for each role.

### Start Checkout as a learner

`POST /api/student/courses/1/checkout`

```json
{}
```

Expect `201`, a `Location` header pointing to the private order URL and a response like this.

```json
{
  "data": {
    "id": 12,
    "course_id": 1,
    "amount": "24.99",
    "currency": "USD",
    "status": "pending",
    "enrollment_id": null,
    "completed_at": null,
    "refunded_at": null,
    "created_at": "2026-12-17T12:00:00.000000Z"
  },
  "checkout_url": "https://checkout.stripe.com/c/pay/example"
}
```

Open the returned URL and use Stripe's sandbox card `4242 4242 4242 4242` with any future expiration and valid test CVC. The real Checkout session carries the metadata and amount needed to match the order. The webhook receives the raw event body and `Stripe-Signature` from Stripe, with no user session headers. Expect `204` and an empty body. A manually edited or unsigned webhook request returns `400`. [Stripe test cards](https://docs.stripe.com/testing)

### Read the order and enrollment as a learner

`GET /api/student/orders/12` has no body. After Stripe confirms payment, expect `200` with the order resource, `status=completed`, a completion timestamp, and an `enrollment_id` if access could be granted. For example:

```json
{"data":{"id":12,"course_id":1,"amount":"24.99","currency":"USD","status":"completed","enrollment_id":8,"completed_at":"2026-12-17T12:01:00.000000Z","refunded_at":null,"created_at":"2026-12-17T12:00:00.000000Z"}}
```

`GET /api/student/orders?status=completed&per_page=15&page=1` has no body and returns `200` with matching resources in `data[]`, plus `links` and `meta`. Query the existing `GET /api/student/enrollments/8` to confirm access. React can use the order ID from the return URL to request status when that page is built.

### Read orders as an instructor or admin

As the approved course owner, `GET /api/instructor/courses/1/orders` and `GET /api/instructor/courses/1/orders/12` have no body and return `200`. Each resource adds `"commission_rate":"20.00"`, `"platform_fee":"5.00"` and `"instructor_earning":"19.99"` to the learner response shape.

As an admin, `GET /api/admin/orders` and `GET /api/admin/orders/12` have no body and return `200`. Each resource adds `student_id`, `stripe_session_id`, and `stripe_payment_intent_id` to the instructor shape. Lists support the same pagination and status filters.

### Verify expiry and refunds

Check the Stripe listener output for webhook delivery when a sandbox session expires. Expect the local order to become `cancelled`. To test refunds, issue a full sandbox refund against the payment you actually made. Expect the order to become `refunded`, its linked enrollment to become revoked, and lesson progress to stay stored. The reportable timestamp comes from when the app processes the confirmed refund.

| HTTP status | Example |
| --- | --- |
| 400 | Missing or invalid webhook signature. |
| 401 | User endpoint called without a session. |
| 403 | Another learner's order, instructor outside the course, or unauthorized staff route. |
| 404 | Missing order or mismatched nested course/order IDs. |
| 409 | Already enrolled or paid, admin revocation, expired Checkout, or payment still awaiting confirmation. |
| 419 | Session write with an invalid CSRF token. |
| 422 | Unsupported course price, protected Checkout fields, invalid list filters, or a signed session that does not match the order. |
| 503 | Stripe configuration missing or Stripe request temporarily unavailable. |

## Full code

The snapshots below show the implementation and tests. The complete generated dependency lock is in `server/composer.lock`.

### `server/database/migrations/2026_12_17_000015_add_checkout_tracking.php`

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->uuid('checkout_key')->nullable()->unique();
            $table->json('checkout_parameters')->nullable();
        });

        Schema::table('enrollments', function (Blueprint $table) {
            $table->string('revocation_reason', 16)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('enrollments', function (Blueprint $table) {
            $table->dropColumn('revocation_reason');
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->dropUnique(['checkout_key']);
            $table->dropColumn(['checkout_key', 'checkout_parameters']);
        });
    }
};
```

### `server/app/Models/Order.php`

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Order extends Model
{
    use HasFactory;

    protected $fillable = [
        'student_id',
        'course_id',
        'amount',
        'currency',
        'commission_rate',
        'platform_fee',
        'instructor_earning',
        'stripe_session_id',
        'stripe_payment_intent_id',
        'status',
        'completed_at',
        'refunded_at',
    ];

    protected function casts(): array
    {
        return [
            'checkout_parameters' => 'array',
            'amount' => 'decimal:2',
            'commission_rate' => 'decimal:2',
            'platform_fee' => 'decimal:2',
            'instructor_earning' => 'decimal:2',
            'completed_at' => 'datetime',
            'refunded_at' => 'datetime',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id')->withTrashed();
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class)->withTrashed();
    }

    public function enrollment(): HasOne
    {
        return $this->hasOne(Enrollment::class);
    }
}
```

### `server/app/Policies/OrderPolicy.php`

```php
<?php

namespace App\Policies;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Order;
use App\Models\User;

class OrderPolicy
{
    public function checkout(User $user, Course $course): bool
    {
        return $user->can('create', [Enrollment::class, $course]);
    }

    public function learnerHistory(User $user): bool
    {
        return $user->can('learn', Enrollment::class);
    }

    public function view(User $user, Order $order): bool
    {
        return $this->learnerHistory($user) && $order->student_id === $user->id;
    }

    public function instructorHistory(User $user, Course $course): bool
    {
        return $user->role === 'instructor' && $user->can('view', $course);
    }

    public function adminHistory(User $user): bool
    {
        return $user->role === 'admin' && $user->status === 'active';
    }
}
```

### `server/app/Http/Requests/Order/StartCheckoutRequest.php`

```php
<?php

namespace App\Http\Requests\Order;

use App\Models\Order;
use Illuminate\Foundation\Http\FormRequest;

class StartCheckoutRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('checkout', [Order::class, $this->route('course')]);
    }

    public function rules(): array
    {
        return [
            'amount' => ['missing'],
            'currency' => ['missing'],
            'student_id' => ['missing'],
            'course_id' => ['missing'],
            'status' => ['missing'],
            'success_url' => ['missing'],
            'cancel_url' => ['missing'],
        ];
    }
}
```

### `server/app/Http/Requests/Order/IndexOrderRequest.php`

```php
<?php

namespace App\Http\Requests\Order;

use App\Models\Order;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IndexOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        if ($this->routeIs('student.*')) {
            return $this->user()->can('learnerHistory', Order::class);
        }
        if ($this->routeIs('instructor.*')) {
            return $this->user()->can('instructorHistory', [Order::class, $this->route('course')]);
        }

        return $this->user()->can('adminHistory', Order::class);
    }

    public function rules(): array
    {
        return [
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
            'status' => ['sometimes', 'required', Rule::in(['pending', 'completed', 'failed', 'cancelled', 'refunded'])],
        ];
    }
}
```

### `server/app/Http/Resources/Order/OrderResource.php`

```php
<?php

namespace App\Http\Resources\Order;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $admin = $request->routeIs('admin.*');

        return [
            'id' => $this->id,
            'course_id' => $this->course_id,
            'amount' => $this->amount,
            'currency' => $this->currency,
            'status' => $this->status,
            'enrollment_id' => $this->enrollment?->id,
            'completed_at' => $this->completed_at?->toISOString(),
            'refunded_at' => $this->refunded_at?->toISOString(),
            'created_at' => $this->created_at?->toISOString(),
            $this->mergeWhen($admin || $request->routeIs('instructor.*'), fn () => [
                'commission_rate' => $this->commission_rate,
                'platform_fee' => $this->platform_fee,
                'instructor_earning' => $this->instructor_earning,
            ]),
            $this->mergeWhen($admin, fn () => [
                'student_id' => $this->student_id,
                'stripe_session_id' => $this->stripe_session_id,
                'stripe_payment_intent_id' => $this->stripe_payment_intent_id,
            ]),
        ];
    }
}
```

### `server/app/Http/Controllers/Order/OrderController.php`

```php
<?php

namespace App\Http\Controllers\Order;

use App\Http\Controllers\Controller;
use App\Http\Requests\Order\IndexOrderRequest;
use App\Http\Requests\Order\StartCheckoutRequest;
use App\Http\Resources\Order\OrderResource;
use App\Models\Course;
use App\Models\Order;
use App\Services\Order\StartCheckout;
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
```

### `server/app/Http/Controllers/Order/StripeWebhookController.php`

```php
<?php

namespace App\Http\Controllers\Order;

use App\Http\Controllers\Controller;
use App\Services\Order\StripeOrderEvents;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Stripe\Exception\ApiErrorException;
use Stripe\Exception\SignatureVerificationException;
use Stripe\Webhook;
use UnexpectedValueException;

class StripeWebhookController extends Controller
{
    public function __invoke(Request $request, StripeOrderEvents $events): Response
    {
        $secret = config('services.stripe.webhook_secret');
        abort_unless(is_string($secret) && $secret !== '', 503, 'Stripe webhook is not configured.');

        try {
            $event = Webhook::constructEvent($request->getContent(), $request->header('Stripe-Signature', ''), $secret);
        } catch (UnexpectedValueException | SignatureVerificationException) {
            abort(400, 'Invalid Stripe webhook.');
        }

        try {
            $events->handle($event);
        } catch (ApiErrorException $exception) {
            logger()->warning('Stripe webhook lookup failed.', [
                'event_id' => $event->id,
                'stripe_request_id' => $exception->getRequestId(),
            ]);
            abort(503, 'Stripe lookup is temporarily unavailable.');
        }

        return response()->noContent();
    }
}
```

### `server/app/Services/Order/StartCheckout.php`

```php
<?php

namespace App\Services\Order;

use App\Models\Course;
use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Stripe\Exception\ApiErrorException;

class StartCheckout
{
    public function __construct(private StripeCheckout $stripe)
    {
    }

    public function start(Course $course, User $learner): array
    {
        abort_unless(config('services.stripe.key') && config('services.stripe.webhook_secret'), 503, 'Stripe is not configured.');

        [$order, $created] = DB::transaction(function () use ($course, $learner): array {
            $course = Course::query()->lockForUpdate()->findOrFail($course->id);
            Gate::authorize('checkout', [Order::class, $course]);
            $this->checkAccess($course, $learner);

            $pending = $course->orders()->where('student_id', $learner->id)->where('status', 'pending')
                ->whereNotNull('checkout_key')->latest('id')->first();
            if ($pending) {
                return [$pending, false];
            }

            $amount = (int) str_replace('.', '', $course->price);
            abort_unless(
                $course->currency === 'USD' && $amount >= 50 && $amount <= 99999999,
                422,
                'Stripe Checkout requires a USD course price from $0.50 to $999,999.99.'
            );

            return [$this->reserve($course, $learner, $amount), true];
        });

        if (! $order->stripe_session_id) {
            abort_if(
                $order->created_at->lte(now()->subHours(23)),
                409,
                'This checkout is awaiting reconciliation. Contact support.'
            );
        }

        try {
            $session = $order->stripe_session_id
                ? $this->stripe->retrieve($order->stripe_session_id)
                : $this->stripe->create($order->checkout_parameters, $order->checkout_key);
        } catch (ApiErrorException $exception) {
            logger()->warning('Stripe Checkout request failed.', [
                'order_id' => $order->id,
                'stripe_request_id' => $exception->getRequestId(),
            ]);
            abort(503, 'Checkout is temporarily unavailable. Try again.');
        }

        $order = DB::transaction(function () use ($order, $session): Order {
            $order = Order::query()->lockForUpdate()->findOrFail($order->id);
            abort_unless(
                is_string($session->id) && $session->id !== ''
                && ($order->stripe_session_id === null || $order->stripe_session_id === $session->id),
                502,
                'Stripe returned an unexpected checkout session.'
            );
            $order->stripe_session_id = $session->id;
            $order->save();

            return $order;
        });

        if ($session->status === 'expired') {
            Order::query()->whereKey($order->id)->where('status', 'pending')->update(['status' => 'cancelled']);
            abort(409, 'Checkout expired. Start a new checkout.');
        }
        abort_unless($order->status === 'pending' && $session->status === 'open' && is_string($session->url)
            && $session->url !== '', 409, 'Checkout is awaiting payment confirmation. Check your order history.');

        return [$order, $session->url, $created];
    }

    private function checkAccess(Course $course, User $learner): void
    {
        $enrollment = $course->enrollments()->where('student_id', $learner->id)->lockForUpdate()->first();
        if ($enrollment) {
            abort_unless(
                $enrollment->status === 'revoked' && $enrollment->revocation_reason === 'refund',
                409,
                'This course already has an enrollment. Check your enrollment or contact support.'
            );
        }

        $completed = $course->orders()->where('student_id', $learner->id)->where('status', 'completed')
            ->whereNotNull('completed_at')->whereNull('refunded_at')->exists();
        abort_if($completed, 409, 'You already have a paid order for this course.');
    }

    private function reserve(Course $course, User $learner, int $amount): Order
    {
        $key = (string) Str::uuid();
        $metadata = ['trenedu_checkout' => $key];
        $frontend = rtrim(config('app.frontend_url'), '/');
        $fee = intdiv($amount * 20 + 50, 100);
        $order = $course->orders()->create([
            'student_id' => $learner->id,
            'amount' => $course->price,
            'currency' => 'USD',
            'commission_rate' => '20.00',
            'platform_fee' => $this->decimal($fee),
            'instructor_earning' => $this->decimal($amount - $fee),
            'status' => 'pending',
        ]);

        $order->checkout_key = $key;
        $order->checkout_parameters = [
            'mode' => 'payment',
            'client_reference_id' => (string) $order->id,
            'integration_identifier' => 'trenedu-course-ymhrbwkn',
            'adaptive_pricing' => ['enabled' => false],
            'success_url' => $frontend.'/checkout/success?order_id='.$order->id,
            'cancel_url' => $frontend.'/checkout/cancel?order_id='.$order->id,
            'metadata' => $metadata,
            'payment_intent_data' => ['metadata' => $metadata],
            'line_items' => [[
                'quantity' => 1,
                'price_data' => [
                    'currency' => 'usd',
                    'unit_amount' => $amount,
                    'product_data' => ['name' => $course->title],
                ],
            ]],
        ];
        $order->save();

        return $order;
    }

    private function decimal(int $cents): string
    {
        return intdiv($cents, 100).'.'.str_pad((string) ($cents % 100), 2, '0', STR_PAD_LEFT);
    }
}
```

### `server/app/Services/Order/StripeCheckout.php`

```php
<?php

namespace App\Services\Order;

use Stripe\Checkout\Session;
use Stripe\StripeClient;

class StripeCheckout
{
    public function create(array $parameters, string $key): Session
    {
        return $this->client()->checkout->sessions->create($parameters, ['idempotency_key' => $key]);
    }

    public function retrieve(string $sessionId): Session
    {
        return $this->client()->checkout->sessions->retrieve($sessionId);
    }

    public function refundedPayment(string $paymentId): array
    {
        $client = $this->client();
        $payment = $client->paymentIntents->retrieve($paymentId);
        $key = $payment->metadata->trenedu_checkout ?? null;
        if (! is_string($key) || $key === '') {
            return ['checkout_key' => null];
        }

        $refunds = $client->refunds->all(['payment_intent' => $paymentId, 'limit' => 100]);
        $total = 0;

        foreach ($refunds->autoPagingIterator() as $refund) {
            if ($refund->status === 'succeeded' && $refund->currency === $payment->currency) {
                $total += $refund->amount;
            }
        }

        return [
            'checkout_key' => $key,
            'currency' => $payment->currency,
            'amount_received' => $payment->amount_received,
            'amount_refunded' => $total,
        ];
    }

    private function client(): StripeClient
    {
        $key = config('services.stripe.key');
        abort_unless(is_string($key) && $key !== '', 503, 'Stripe is not configured.');

        return new StripeClient($key);
    }
}
```

### `server/app/Services/Order/StripeOrderEvents.php`

```php
<?php

namespace App\Services\Order;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Order;
use Illuminate\Support\Facades\DB;
use Stripe\Event;
use Stripe\StripeObject;

class StripeOrderEvents
{
    public function __construct(private StripeCheckout $stripe)
    {
    }

    public function handle(Event $event): void
    {
        $object = $event->data->object;
        switch ($event->type) {
            case 'checkout.session.completed':
            case 'checkout.session.async_payment_succeeded':
            case 'checkout.session.async_payment_failed':
            case 'checkout.session.expired':
                if ($object->object === 'checkout.session') {
                    $this->checkout($event->type, $object);
                }
                break;
            case 'refund.created':
            case 'refund.updated':
                if ($object->object === 'refund' && $object->status === 'succeeded'
                    && is_string($object->payment_intent)) {
                    $this->refund($object->payment_intent);
                }
                break;
        }
    }

    private function checkout(string $event, StripeObject $session): void
    {
        $order = $this->findOrder($session->metadata->trenedu_checkout ?? null);
        if (! $order) {
            return;
        }

        DB::transaction(function () use ($order, $event, $session): void {
            $course = Course::withTrashed()->lockForUpdate()->findOrFail($order->course_id);
            $order = $course->orders()->lockForUpdate()->findOrFail($order->id);
            abort_unless($session->mode === 'payment'
                && $session->client_reference_id === (string) $order->id
                && is_string($session->id) && $session->id !== ''
                && ($order->stripe_session_id === null || $session->id === $order->stripe_session_id)
                && $session->currency === strtolower($order->currency)
                && $session->amount_total === $this->amountInCents($order), 422, 'Checkout session does not match the order.');

            $order->stripe_session_id = $session->id;

            if ($event === 'checkout.session.expired' || $event === 'checkout.session.async_payment_failed') {
                if ($order->status === 'pending') {
                    $order->status = $event === 'checkout.session.expired' ? 'cancelled' : 'failed';
                }
            } elseif ($session->payment_status === 'paid' && $session->status === 'complete') {
                $this->complete($course, $order, $session->payment_intent);
            }

            $order->save();
        });
    }

    private function complete(Course $course, Order $order, mixed $paymentId): void
    {
        abort_unless(
            is_string($paymentId) && $paymentId !== ''
            && ($order->stripe_payment_intent_id === null || $paymentId === $order->stripe_payment_intent_id),
            422,
            'Payment does not match the order.'
        );

        $order->stripe_payment_intent_id = $paymentId;
        $order->completed_at ??= now();
        if ($order->status === 'refunded' || $order->status === 'completed') {
            return;
        }

        $order->status = 'completed';
        $this->grantEnrollment($course, $order);
    }

    private function grantEnrollment(Course $course, Order $order): void
    {
        $learner = $order->student;
        if (! $learner || $learner->trashed()
            || ($learner->requiresEmailVerification() && ! $learner->hasVerifiedEmail())
            || ! $learner->can('create', [Enrollment::class, $course])) {
            return;
        }

        $enrollment = $course->enrollments()->where('student_id', $learner->id)->lockForUpdate()->first();
        if (! $enrollment) {
            $course->enrollments()->create([
                'student_id' => $learner->id,
                'order_id' => $order->id,
                'status' => 'active',
                'enrolled_at' => now(),
            ]);

            return;
        }

        if ($enrollment->status === 'revoked' && $enrollment->revocation_reason === 'refund') {
            $enrollment->order_id = $order->id;
            $enrollment->status = $enrollment->completed_at === null ? 'active' : 'completed';
            $enrollment->revocation_reason = null;
            $enrollment->revoked_at = null;
            $enrollment->save();
        }
    }

    private function refund(string $paymentId): void
    {
        $payment = $this->stripe->refundedPayment($paymentId);
        $order = $this->findOrder($payment['checkout_key']);
        if (! $order || $payment['amount_refunded'] < $this->amountInCents($order)) {
            return;
        }

        DB::transaction(function () use ($payment, $order, $paymentId): void {
            $course = Course::withTrashed()->lockForUpdate()->findOrFail($order->course_id);
            $order = $course->orders()->lockForUpdate()->findOrFail($order->id);
            abort_unless(
                $payment['currency'] === strtolower($order->currency)
                && $payment['amount_received'] === $this->amountInCents($order)
                && ($order->stripe_payment_intent_id === null || $paymentId === $order->stripe_payment_intent_id),
                422,
                'Refund does not match the order.'
            );

            $order->stripe_payment_intent_id = $paymentId;
            $order->status = 'refunded';
            $order->refunded_at ??= now();
            $order->save();

            $enrollment = $order->enrollment()->lockForUpdate()->first();
            if ($enrollment && in_array($enrollment->status, ['active', 'completed'], true)
                && $enrollment->revoked_at === null) {
                $enrollment->status = 'revoked';
                $enrollment->revocation_reason = 'refund';
                $enrollment->revoked_at = now();
                $enrollment->save();
            }
        });
    }

    private function findOrder(mixed $key): ?Order
    {
        return is_string($key) && $key !== '' ? Order::query()->where('checkout_key', $key)->first() : null;
    }

    private function amountInCents(Order $order): int
    {
        return (int) str_replace('.', '', $order->amount);
    }
}
```

### `server/app/Http/Controllers/Enrollment/EnrollmentController.php`

```php
<?php

namespace App\Http\Controllers\Enrollment;

use App\Http\Controllers\Controller;
use App\Http\Requests\Enrollment\IndexEnrollmentRequest;
use App\Http\Requests\Enrollment\StoreEnrollmentRequest;
use App\Http\Requests\Enrollment\UpdateEnrollmentRequest;
use App\Http\Resources\Enrollment\EnrollmentResource;
use App\Models\Course;
use App\Models\Enrollment;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class EnrollmentController extends Controller
{
    public function mine(IndexEnrollmentRequest $request): AnonymousResourceCollection
    {
        return $this->listing($request, $request->user()->enrollments());
    }

    public function index(IndexEnrollmentRequest $request, Course $course): AnonymousResourceCollection
    {
        return $this->listing($request, $course->enrollments());
    }

    private function listing(IndexEnrollmentRequest $request, HasMany $query): AnonymousResourceCollection
    {
        if ($request->has('status')) {
            $query->where('status', $request->validated('status'));
        }

        return EnrollmentResource::collection($query->with('course')->orderBy('id')
            ->paginate($request->integer('per_page', 15))->withQueryString());
    }

    public function store(StoreEnrollmentRequest $request, Course $course): JsonResponse
    {
        [$enrollment, $created] = DB::transaction(function () use ($request, $course): array {
            $parent = Course::query()->lockForUpdate()->findOrFail($course->id);
            Gate::authorize('create', [Enrollment::class, $parent]);
            $existing = $parent->enrollments()->where('student_id', $request->user()->id)->lockForUpdate()->first();
            if ($existing !== null) {
                abort_if($existing->status === 'revoked' || $existing->revoked_at !== null, 409, 'Enrollment is revoked. Contact an administrator.');

                return [$existing, false];
            }
            $orderId = $this->qualifyingOrder($parent, $request->user()->id);

            return [$parent->enrollments()->create([
                'student_id' => $request->user()->id, 'order_id' => $orderId,
                'status' => 'active', 'enrolled_at' => now(),
            ]), true];
        });

        return (new EnrollmentResource($enrollment->refresh()->load('course')))->response()
            ->setStatusCode($created ? 201 : 200)
            ->header('Location', route('student.enrollments.show', $enrollment));
    }

    public function show(Request $request, Course $course, Enrollment $enrollment): EnrollmentResource
    {
        Gate::authorize('review', [Enrollment::class, $course]);
        Gate::authorize('view', $enrollment);

        return new EnrollmentResource($enrollment->load('course'));
    }

    public function showMine(Request $request, Enrollment $enrollment): EnrollmentResource
    {
        abort_unless($request->user()->id === $enrollment->student_id, 403);
        Gate::authorize('view', $enrollment);

        return new EnrollmentResource($enrollment->load('course'));
    }

    public function update(UpdateEnrollmentRequest $request, Course $course, Enrollment $enrollment): EnrollmentResource
    {
        $updated = DB::transaction(function () use ($request, $course, $enrollment): Enrollment {
            $parent = Course::query()->lockForUpdate()->findOrFail($course->id);
            $locked = $parent->enrollments()->lockForUpdate()->findOrFail($enrollment->id);
            $locked->setRelation('course', $parent);
            Gate::authorize('update', $locked);
            $status = $request->validated('status');
            if ($status !== 'revoked') {
                $student = $locked->student;
                abort_unless($student && ! $student->trashed() && $student->status === 'active'
                    && in_array($student->role, ['student', 'instructor'], true)
                    && $parent->instructor_id !== $student->id, 409, 'The learner is not eligible for access.');
                // Keep the original free grant if the catalog price changed later.
                if ($locked->order_id !== null) {
                    $locked->order_id = $this->qualifyingOrder($parent, $locked->student_id, true);
                }
            }
            $locked->status = $status;
            $locked->revocation_reason = $status === 'revoked' ? 'admin' : null;
            $locked->revoked_at = $status === 'revoked' ? ($locked->revoked_at ?? now()) : null;
            if ($status === 'completed') {
                $locked->completed_at ??= now();
            } elseif ($status === 'active') {
                $locked->completed_at = null;
            }
            $locked->save();

            return $locked;
        });

        return new EnrollmentResource($updated->refresh()->load('course'));
    }

    private function qualifyingOrder(Course $course, int $studentId, bool $requireOrder = false): ?int
    {
        if (! $requireOrder && $course->price === '0.00') {
            return null;
        }
        $order = $course->orders()->where('student_id', $studentId)->where('status', 'completed')
            ->whereNotNull('completed_at')->whereNull('refunded_at')->where('amount', '>', 0)
            ->where('currency', $course->currency)->orderByDesc('id')->lockForUpdate()->first();
        abort_unless($order, 409, 'A completed, unrefunded order is required for this course.');

        return $order->id;
    }
}
```

### `server/routes/api.php`

```php
<?php

use App\Http\Controllers\Auth\CurrentUserController;
use App\Http\Controllers\Order\StripeWebhookController;
use Illuminate\Support\Facades\Route;
use Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful;

Route::post('stripe/webhook', StripeWebhookController::class)
    ->withoutMiddleware(EnsureFrontendRequestsAreStateful::class)->name('stripe.webhook');

Route::middleware(['auth:sanctum', 'active', 'verified'])->group(function () {
    Route::get('/user', CurrentUserController::class)->name('user.show');
    require __DIR__.'/api/admin.php';
    require __DIR__.'/api/instructor.php';
    require __DIR__.'/api/student.php';
});
```

### `server/routes/api/student.php`

```php
<?php

use App\Http\Controllers\Submission\SubmissionController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Enrollment\EnrollmentController;
use App\Http\Controllers\Progress\LessonProgressController;
use App\Http\Controllers\Order\OrderController;
use App\Http\Controllers\Review\LearnerReviewController;
use App\Http\Controllers\Review\ReviewReportController;

Route::prefix('student')->name('student.')->group(function () {
    Route::post('courses/{course}/checkout', [OrderController::class, 'checkout'])->name('courses.checkout');
    Route::get('orders', [OrderController::class, 'mine'])->name('orders.index');
    Route::get('orders/{order}', [OrderController::class, 'showMine'])->name('orders.show');
    Route::apiResource('courses.reviews.reports', ReviewReportController::class)->only('store')->scoped();
    Route::apiResource('courses.reviews', LearnerReviewController::class)->scoped();
    Route::get('courses/{course}/progress', [LessonProgressController::class, 'mine'])->name('courses.progress.index');
    Route::get('courses/{course}/lessons/{lesson}/progress', [LessonProgressController::class, 'show'])
        ->scopeBindings()->name('courses.lessons.progress.show');
    Route::put('courses/{course}/lessons/{lesson}/progress', [LessonProgressController::class, 'update'])
        ->scopeBindings()->name('courses.lessons.progress.update');
    Route::get('enrollments', [EnrollmentController::class, 'mine'])->name('enrollments.index');
    Route::get('enrollments/{enrollment}', [EnrollmentController::class, 'showMine'])->name('enrollments.show');
    Route::post('courses/{course}/enrollments', [EnrollmentController::class, 'store'])->name('courses.enrollments.store');
    Route::apiResource('courses.lessons.tasks.submissions', SubmissionController::class)
        ->only(['index', 'store', 'show'])->scoped();
});
```

### `server/routes/api/instructor.php`

```php
<?php

use App\Http\Controllers\Course\CourseController;
use App\Http\Controllers\Lesson\LessonController;
use App\Http\Controllers\Lesson\ResourceController;
use App\Http\Controllers\Lesson\TaskController;
use App\Models\Course;
use App\Http\Controllers\Submission\SubmissionController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Enrollment\EnrollmentController;
use App\Http\Controllers\Progress\LessonProgressController;
use App\Http\Controllers\Order\OrderController;
use App\Http\Controllers\Review\ManageReviewController;
use App\Http\Controllers\Review\ReviewReportController;

Route::prefix('instructor')->name('instructor.')->can('teach', Course::class)->group(function () {
    Route::get('courses/{course}/orders', [OrderController::class, 'forCourse'])->name('courses.orders.index');
    Route::get('courses/{course}/orders/{order}', [OrderController::class, 'showForCourse'])
        ->scopeBindings()->name('courses.orders.show');
    Route::apiResource('courses.reviews.reports', ReviewReportController::class)->only('store')->scoped();
    Route::apiResource('courses.reviews', ManageReviewController::class)->only('index');
    Route::get('courses/{course}/enrollments/{enrollment}/progress', [LessonProgressController::class, 'index'])
        ->scopeBindings()->name('courses.enrollments.progress.index');
    Route::apiResource('courses.enrollments', EnrollmentController::class)->only(['index', 'show'])->scoped();
    Route::apiResource('courses', CourseController::class);
    Route::apiResource('courses.lessons', LessonController::class)->scoped();
    Route::apiResource('courses.lessons.resources', ResourceController::class)->scoped();
    Route::apiResource('courses.lessons.tasks', TaskController::class)->scoped();
    Route::apiResource('courses.lessons.tasks.submissions', SubmissionController::class)
        ->only(['index', 'show', 'update'])->scoped();
});
```

### `server/routes/api/admin.php`

```php
<?php

use App\Http\Controllers\Admin\InstructorController;
use App\Http\Controllers\Admin\CategoryController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Course\CourseController;
use App\Http\Controllers\Lesson\LessonController;
use App\Http\Controllers\Lesson\ResourceController;
use App\Http\Controllers\Lesson\TaskController;
use App\Http\Controllers\Submission\SubmissionController;
use App\Http\Controllers\Enrollment\EnrollmentController;
use App\Http\Controllers\Progress\LessonProgressController;
use App\Http\Controllers\Order\OrderController;
use App\Http\Controllers\Review\ManageReviewController;
use App\Http\Controllers\Review\ManageReviewReportController;

Route::prefix('admin')->name('admin.')->middleware('admin')->group(function () {
    Route::apiResource('orders', OrderController::class)->only(['index', 'show']);
    Route::apiResource('review-reports', ManageReviewReportController::class)->only(['index', 'show']);
    Route::patch('review-reports/{review_report}', [ManageReviewReportController::class, 'update'])
        ->name('review-reports.update');
    Route::apiResource('courses.reviews', ManageReviewController::class)->only('index');
    Route::patch('courses/{course}/reviews/{review}/visibility', [ManageReviewController::class, 'moderate'])
        ->scopeBindings()->name('courses.reviews.visibility');
    Route::get('courses/{course}/enrollments/{enrollment}/progress', [LessonProgressController::class, 'index'])
        ->scopeBindings()->name('courses.enrollments.progress.index');
    Route::apiResource('courses.enrollments', EnrollmentController::class)->only(['index', 'show', 'update'])->scoped();
    Route::apiResource('categories', CategoryController::class);
    Route::apiResource('courses', CourseController::class);
    Route::apiResource('courses.lessons', LessonController::class)->scoped();
    Route::apiResource('courses.lessons.resources', ResourceController::class)->scoped();
    Route::apiResource('courses.lessons.tasks', TaskController::class)->scoped();
    Route::apiResource('courses.lessons.tasks.submissions', SubmissionController::class)
        ->only(['index', 'show', 'update'])->scoped();
    Route::apiResource('instructors', InstructorController::class)->only('store');
});
```

### `server/config/services.php`

```php
<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'stripe' => [
        'key' => env('STRIPE_KEY'),
        'webhook_secret' => env('STRIPE_WEBHOOK_SECRET'),
    ],

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

];
```

### `server/composer.json`

```json
{
    "$schema": "https://getcomposer.org/schema.json",
    "name": "laravel/laravel",
    "type": "project",
    "description": "The skeleton application for the Laravel framework.",
    "keywords": ["laravel", "framework"],
    "license": "MIT",
    "require": {
        "php": "^8.2",
        "laravel/framework": "^12.0",
        "laravel/sanctum": "^4.0",
        "laravel/tinker": "^2.10.1",
        "stripe/stripe-php": "^23.1"
    },
    "require-dev": {
        "fakerphp/faker": "^1.23",
        "laravel/breeze": "^2.0",
        "laravel/pail": "^1.2.2",
        "laravel/pint": "^1.24",
        "laravel/sail": "^1.41",
        "mockery/mockery": "^1.6",
        "nunomaduro/collision": "^8.6",
        "phpunit/phpunit": "^11.5.50"
    },
    "autoload": {
        "psr-4": {
            "App\\": "app/",
            "Database\\Factories\\": "database/factories/",
            "Database\\Seeders\\": "database/seeders/"
        }
    },
    "autoload-dev": {
        "psr-4": {
            "Tests\\": "tests/"
        }
    },
    "scripts": {
        "setup": [
            "composer install",
            "@php -r \"file_exists('.env') || copy('.env.example', '.env');\"",
            "@php artisan key:generate",
            "@php artisan migrate --force",
            "npm install",
            "npm run build"
        ],
        "dev": [
            "Composer\\Config::disableProcessTimeout",
            "npx concurrently -c \"#93c5fd,#c4b5fd,#fb7185,#fdba74\" \"php artisan serve\" \"php artisan queue:listen --tries=1 --timeout=0\" \"php artisan pail --timeout=0\" \"npm run dev\" --names=server,queue,logs,vite --kill-others"
        ],
        "test": [
            "@php artisan config:clear --ansi",
            "@php artisan test"
        ],
        "post-autoload-dump": [
            "Illuminate\\Foundation\\ComposerScripts::postAutoloadDump",
            "@php artisan package:discover --ansi"
        ],
        "post-update-cmd": [
            "@php artisan vendor:publish --tag=laravel-assets --ansi --force"
        ],
        "post-root-package-install": [
            "@php -r \"file_exists('.env') || copy('.env.example', '.env');\""
        ],
        "post-create-project-cmd": [
            "@php artisan key:generate --ansi",
            "@php -r \"file_exists('database/database.sqlite') || touch('database/database.sqlite');\"",
            "@php artisan migrate --graceful --ansi"
        ],
        "pre-package-uninstall": [
            "Illuminate\\Foundation\\ComposerScripts::prePackageUninstall"
        ]
    },
    "extra": {
        "laravel": {
            "dont-discover": []
        }
    },
    "config": {
        "optimize-autoloader": true,
        "preferred-install": "dist",
        "sort-packages": true,
        "allow-plugins": {
            "pestphp/pest-plugin": true,
            "php-http/discovery": true
        }
    },
    "minimum-stability": "stable",
    "prefer-stable": true
}
```

### `server/tests/Feature/Order/CourseOrderTest.php`

```php
<?php

namespace Tests\Feature\Order;

use App\Models\Category;
use App\Models\Course;
use App\Models\Order;
use App\Models\User;
use App\Services\Order\StripeCheckout;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Stripe\Checkout\Session;
use Stripe\Exception\ApiConnectionException;
use Tests\TestCase;

class CourseOrderTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.stripe.key' => 'test-fixture', 'services.stripe.webhook_secret' => 'test-signing-fixture']);
    }

    public function test_checkout_retries_use_the_same_frozen_price_and_idempotency_key(): void
    {
        [$course, $student, $owner] = $this->scenario();
        $url = "/api/student/courses/{$course->id}/checkout";
        $this->postJson($url)->assertUnauthorized();
        $this->signInAs($owner)->postJson($url)->assertForbidden();
        $this->signInAs($student)->postJson($url, ['amount' => 1, 'success_url' => 'https://example.com'])
            ->assertUnprocessable()->assertJsonValidationErrors(['amount', 'success_url']);

        $mock = $this->mock(StripeCheckout::class);
        $mock->shouldReceive('create')->once()->withArgs(function (array $params, string $key): bool {
            return $params['line_items'][0]['price_data']['unit_amount'] === 2499
                && $params['payment_intent_data']['metadata']['trenedu_checkout'] === $key
                && $params['success_url'] === 'http://localhost:5173/checkout/success?order_id=1';
        })->andThrow(ApiConnectionException::factory('Simulated timeout'));
        $this->postJson($url)->assertServiceUnavailable();
        $order = Order::query()->sole();
        $course->update(['price' => '31.00', 'title' => 'Updated']);
        $session = Session::constructFrom(['id' => 'cs_fixture', 'status' => 'open', 'url' => 'https://checkout.stripe.com/example']);
        $mock->shouldReceive('create')->once()->with($order->checkout_parameters, $order->checkout_key)->andReturn($session);
        $mock->shouldReceive('retrieve')->once()->with('cs_fixture')->andReturn($session);

        $this->postJson($url)->assertOk()->assertJsonPath('data.amount', '24.99')
            ->assertJsonPath('data.enrollment_id', null)->assertJsonPath('checkout_url', $session->url);
        $this->postJson($url)->assertOk()->assertJsonPath('data.id', $order->id);
        $this->assertDatabaseHas('orders', ['id' => $order->id, 'platform_fee' => 5, 'instructor_earning' => 19.99]);
        $this->assertDatabaseCount('orders', 1);
        $this->assertDatabaseCount('enrollments', 0);
    }

    public function test_webhooks_check_signature_amount_and_payment_before_granting_access_once(): void
    {
        [$course, $student] = $this->scenario();
        $order = $this->pending($course, $student);
        $payload = $this->checkoutSession($order);
        $this->webhook('checkout.session.completed', $payload, false)->assertBadRequest();
        $this->webhook('checkout.session.completed', array_replace($payload, ['amount_total' => 1]))->assertUnprocessable();
        $this->webhook('checkout.session.completed', array_replace($payload, ['payment_status' => 'unpaid']))->assertNoContent();
        $this->assertDatabaseCount('enrollments', 0);
        $this->webhook('checkout.session.async_payment_succeeded', $payload)->assertNoContent();
        $completedAt = $order->fresh()->completed_at;
        $this->assertNotNull($completedAt);
        $this->webhook('checkout.session.completed', $payload)->assertNoContent();
        $this->webhook('checkout.session.async_payment_failed', $payload)->assertNoContent();
        $this->assertTrue($order->fresh()->completed_at->equalTo($completedAt));
        $this->assertDatabaseHas('enrollments', ['student_id' => $student->id, 'order_id' => $order->id, 'status' => 'active']);
        $this->assertDatabaseCount('enrollments', 1);
        $this->signInAs($student)->postJson("/api/student/courses/{$course->id}/checkout")->assertConflict();
    }

    public function test_checkout_rejects_free_courses_and_returns_a_created_order_with_location(): void
    {
        [$course, $student] = $this->scenario();
        $url = "/api/student/courses/{$course->id}/checkout";
        $course->update(['price' => '0.00']);
        $this->signInAs($student)->postJson($url)->assertUnprocessable();
        $this->assertDatabaseCount('orders', 0);

        $course->update(['price' => '24.99']);
        $this->mock(StripeCheckout::class)->shouldReceive('create')->once()->andReturn(Session::constructFrom([
            'id' => 'cs_fixture', 'status' => 'open', 'url' => 'https://checkout.stripe.com/example',
        ]));
        $this->postJson($url)->assertCreated()
            ->assertHeader('Location', route('student.orders.show', Order::query()->sole()))
            ->assertJsonPath('data.status', 'pending');
    }

    public function test_expiry_failure_and_ineligible_fulfillment_do_not_grant_access(): void
    {
        [$course, $student] = $this->scenario();
        $order = $this->pending($course, $student);
        $this->webhook('checkout.session.expired', $this->checkoutSession($order))->assertNoContent();
        $this->assertSame('cancelled', $order->fresh()->status);
        $second = $this->pending($course, $student, 'other');
        $this->webhook('checkout.session.async_payment_failed', $this->checkoutSession($second))->assertNoContent();
        $this->assertSame('failed', $second->fresh()->status);

        $third = $this->pending($course, $student, 'third');
        $course->delete();
        $this->webhook('checkout.session.completed', $this->checkoutSession($third))->assertNoContent();
        $this->assertSame('completed', $third->fresh()->status);
        $this->assertDatabaseCount('enrollments', 0);
    }

    public function test_full_refund_revokes_only_linked_access_and_paid_retry_restores_it(): void
    {
        [$course, $student] = $this->scenario();
        $order = $this->pending($course, $student);
        $this->webhook('checkout.session.completed', $this->checkoutSession($order))->assertNoContent();
        $enrollment = $order->enrollment()->sole();
        $enrollment->update(['status' => 'completed', 'completed_at' => now()]);
        $refund = ['object' => 'refund', 'status' => 'succeeded', 'payment_intent' => 'pi_order'];
        $amounts = ['checkout_key' => $order->checkout_key, 'amount_received' => 2499, 'currency' => 'usd'];
        $this->mock(StripeCheckout::class)->shouldReceive('refundedPayment')->with('pi_order')->times(3)
            ->andReturn($amounts + ['amount_refunded' => 100], $amounts + ['amount_refunded' => 2499], $amounts + ['amount_refunded' => 2499]);
        $this->webhook('refund.created', $refund)->assertNoContent();
        $this->assertSame('completed', $enrollment->fresh()->status);
        $this->webhook('refund.updated', $refund)->assertNoContent();
        $this->assertSame('refunded', $order->fresh()->status);
        $this->assertSame('refund', $enrollment->fresh()->revocation_reason);

        $repurchase = $this->pending($course, $student, 'repurchase');
        $this->webhook('checkout.session.completed', $this->checkoutSession($repurchase))->assertNoContent();
        $this->webhook('refund.updated', $refund)->assertNoContent();
        $this->assertSame($repurchase->id, $enrollment->fresh()->order_id);
        $this->assertSame('completed', $enrollment->fresh()->status);
        $this->assertNull($enrollment->fresh()->revoked_at);
        $this->assertDatabaseCount('enrollments', 1);
    }

    public function test_refund_delivered_before_checkout_completion_never_grants_access(): void
    {
        [$course, $student] = $this->scenario();
        $order = $this->pending($course, $student);
        $this->mock(StripeCheckout::class)->shouldReceive('refundedPayment')->once()->with('pi_order')->andReturn([
            'checkout_key' => $order->checkout_key, 'amount_received' => 2499, 'amount_refunded' => 2499, 'currency' => 'usd',
        ]);
        $this->webhook('refund.updated', ['object' => 'refund', 'status' => 'succeeded', 'payment_intent' => 'pi_order'])
            ->assertNoContent();
        $this->webhook('checkout.session.completed', $this->checkoutSession($order))->assertNoContent();
        $this->assertSame('refunded', $order->fresh()->status);
        $this->assertDatabaseCount('enrollments', 0);
    }

    public function test_order_reads_are_role_scoped_and_admin_fields_are_private(): void
    {
        [$course, $student, $owner] = $this->scenario();
        $order = $this->pending($course, $student);
        $this->pending($course, User::factory()->create(), 'other');
        $studentUrl = "/api/student/orders/{$order->id}";
        $instructorUrl = "/api/instructor/courses/{$course->id}/orders";
        $this->signInAs($student)->getJson('/api/student/orders?status=pending')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson($studentUrl)->assertOk()->assertJsonMissingPath('data.student_id')
            ->assertJsonMissingPath('data.stripe_session_id')->assertJsonMissingPath('data.platform_fee');
        $this->getJson('/api/student/orders?status=bad')->assertUnprocessable()->assertJsonValidationErrors('status');
        $this->signInAs(User::factory()->create())->getJson($studentUrl)->assertForbidden();
        $this->signInAs($owner)->getJson("$instructorUrl/{$order->id}")->assertOk()
            ->assertJsonPath('data.instructor_earning', '19.99')->assertJsonMissingPath('data.student_id');
        $other = $course->replicate();
        $other->slug = 'other';
        $other->save();
        $this->getJson("/api/instructor/courses/{$other->id}/orders/{$order->id}")->assertNotFound();
        $this->getJson('/api/admin/orders')->assertForbidden();
        $this->signInAs(User::factory()->create(['role' => 'admin']))->getJson("/api/admin/orders/{$order->id}")
            ->assertOk()->assertJsonPath('data.student_id', $student->id)->assertJsonPath('data.stripe_session_id', 'cs_order');
        $this->getJson('/api/admin/orders')->assertOk()->assertJsonCount(2, 'data');
    }

    private function webhook(string $type, array $object, bool $valid = true): TestResponse
    {
        $body = json_encode(['id' => 'evt_fixture', 'object' => 'event', 'type' => $type, 'data' => ['object' => $object]], JSON_THROW_ON_ERROR);
        $time = time();
        $signature = hash_hmac('sha256', "$time.$body", $valid ? 'test-signing-fixture' : 'wrong');

        return $this->call('POST', '/api/stripe/webhook', [], [], [], [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_STRIPE_SIGNATURE' => "t=$time,v1=$signature",
        ], $body);
    }

    private function checkoutSession(Order $order): array
    {
        return [
            'object' => 'checkout.session',
            'id' => $order->stripe_session_id,
            'payment_intent' => str_replace('cs_', 'pi_', $order->stripe_session_id),
            'client_reference_id' => (string) $order->id,
            'mode' => 'payment',
            'payment_status' => 'paid',
            'status' => 'complete',
            'currency' => 'usd',
            'amount_total' => 2499,
            'metadata' => ['trenedu_checkout' => $order->checkout_key],
        ];
    }

    private function pending(Course $course, User $student, string $suffix = 'order'): Order
    {
        $order = $course->orders()->create([
            'student_id' => $student->id, 'amount' => '24.99', 'currency' => 'USD', 'status' => 'pending',
            'platform_fee' => '5.00', 'instructor_earning' => '19.99', 'stripe_session_id' => 'cs_'.$suffix,
        ]);
        $order->checkout_key = '48eac965-7889-4bf8-99aa-'.substr(md5($suffix), 0, 12);
        $order->save();

        return $order;
    }

    private function signInAs(User $user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->actingAs($user, 'web');
    }

    private function scenario(): array
    {
        $owner = User::factory()->create(['role' => 'instructor']);
        $owner->instructorProfile()->create(['approval_status' => 'approved']);
        $category = Category::create(['name' => 'Development', 'slug' => 'development']);
        $course = $owner->courses()->create([
            'category_id' => $category->id, 'title' => 'Laravel', 'slug' => 'laravel',
            'description' => 'Learn', 'price' => '24.99', 'status' => 'published',
        ]);

        return [$course, User::factory()->create(), $owner];
    }
}
```
