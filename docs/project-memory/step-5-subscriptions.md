# Instructor subscriptions and Stripe Billing

The API sells one instructor premium tier with monthly and yearly billing options. Each option uses a separate recurring Stripe Price on the same Product. Stripe-hosted Checkout collects the initial payment. Stripe Billing handles renewals. Instructors use the Stripe Customer Portal for invoices, payment methods, and cancellation. Admins can inspect subscription history and billing alerts.

## Setup and commands

Use the Stripe SDK already pinned in `server/composer.lock`. Run these commands from `server` with the PHP version used by this checkout. The scaffold commands document the source paths. The files are already implemented.

```powershell
rtk proxy composer install
rtk proxy php artisan make:migration add_billing_tracking_to_subscriptions
rtk proxy php artisan make:policy SubscriptionPolicy --model=Subscription
rtk proxy php artisan make:controller Subscription/SubscriptionController
rtk proxy php artisan make:request Subscription/StartSubscriptionRequest
rtk proxy php artisan make:request Subscription/StartBillingPortalRequest
rtk proxy php artisan make:request Subscription/IndexSubscriptionRequest
rtk proxy php artisan make:resource Subscription/SubscriptionResource
rtk proxy php artisan make:resource Subscription/PremiumPlanResource
rtk proxy php artisan make:test Subscription/InstructorSubscriptionTest
rtk proxy php artisan migrate
rtk proxy php artisan config:clear
rtk proxy php artisan route:list --path=subscription
rtk proxy php artisan route:list --path=stripe/webhook
rtk proxy php artisan test --filter=InstructorSubscriptionTest
```

Create a Premium Product in a Stripe sandbox with positive fixed recurring Prices for month and year. Set both variables to enable both options. Leave one blank to omit that option from the catalog. The app verifies the billing interval and reads the exact amount and currency from Stripe. Use a restricted key with access to read Prices, Subscriptions, Invoices, Invoice Payments, Charges, Refunds and Payment Intents and to create Checkout and Billing Portal Sessions. [Stripe Products and Prices](https://docs.stripe.com/products-prices/how-products-and-prices-work), [Stripe API keys](https://docs.stripe.com/keys)

```dotenv
STRIPE_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_PREMIUM_MONTHLY_PRICE=
STRIPE_PREMIUM_YEARLY_PRICE=
FRONTEND_URL=http://localhost:5173
```

Enable invoices, payment method updates, and subscription cancellation in the sandbox Customer Portal. Configure cancellation at period end if you want the instructor to keep paid access until then. Keep plan and quantity changes disabled because this integration validates the original price and a quantity of one. The portal and Checkout return to `/instructor/billing` at `FRONTEND_URL`. React can read the subscription there when that page is built. [Stripe Customer Portal configuration](https://docs.stripe.com/customer-management/integrate-customer-portal)

Continue using the course order webhook URL. Subscribe the endpoint to the following snapshot events, retaining the course order events. For local testing set `STRIPE_WEBHOOK_SECRET` from the listener output and clear config. For deployment use the signing secret of the registered HTTPS endpoint and configure the event destination to use a current version. [Stripe webhook setup](https://docs.stripe.com/webhooks), [Stripe Billing events](https://docs.stripe.com/billing/subscriptions/webhooks)

```powershell
rtk proxy php artisan serve --host=localhost --port=8000
rtk proxy stripe listen --latest --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed,checkout.session.expired,refund.created,refund.updated,customer.subscription.created,customer.subscription.updated,customer.subscription.deleted,customer.subscription.paused,customer.subscription.resumed,invoice.paid,invoice.payment_failed,charge.refunded,charge.dispute.created,radar.early_fraud_warning.created --forward-to http://localhost:8000/api/stripe/webhook
```

Before collecting tax, configure the recurring product's tax settings and registrations where applicable. Automatic tax is currently disabled in this integration. [Stripe Tax for recurring payments](https://docs.stripe.com/billing/taxes/collect-taxes)

## Files

| File under `server` | Purpose |
| --- | --- |
| `database/migrations/2026_12_17_000016_add_billing_tracking_to_subscriptions.php` | Stores retry parameters, paid invoice and period, and billing alerts. |
| `app/Models/Subscription.php` | Casts the new fields and evaluates premium access. |
| `app/Policies/SubscriptionPolicy.php` | Authorizes the catalog, purchase, private history, portal, and admin inspection. |
| `app/Http/Requests/Subscription/StartSubscriptionRequest.php` | Validates the plan and rejects client-controlled Stripe IDs and redirect URLs. |
| `app/Http/Requests/Subscription/StartBillingPortalRequest.php` | Authorizes portal access and rejects client-controlled customer and return URL. |
| `app/Http/Requests/Subscription/IndexSubscriptionRequest.php` | Authorizes lists and validates filters and pagination. |
| `app/Http/Resources/Subscription/SubscriptionResource.php` | Provides subscription data and admin-only billing identifiers and alerts. |
| `app/Http/Resources/Subscription/PremiumPlanResource.php` | Returns purchase options with current Stripe prices. |
| `app/Http/Controllers/Subscription/SubscriptionController.php` | Serves the role-specific subscription endpoints. |
| `app/Services/Subscription/InstructorBilling.php` | Reserves a local Checkout attempt and opens hosted sessions. |
| `app/Services/Subscription/StripeBilling.php` | Calls Stripe's PHP SDK. |
| `app/Services/Subscription/StripeSubscriptionEvents.php` | Synchronizes subscription state, paid periods, and billing alerts. |
| `app/Http/Controllers/Billing/StripeWebhookController.php` | Verifies the raw-body signature and dispatches course and subscription events. |
| `routes/api.php`, `routes/api/instructor.php`, `routes/api/admin.php` | Register the existing webhook URL and the new API routes. |
| `config/services.php`, `.env.example` | Configure Stripe Price IDs by environment. |
| `tests/Feature/Subscription/InstructorSubscriptionTest.php` | Exercises Checkout, role boundaries, and signed billing events. |

## Sandbox verification results

On 2026-12-17, the `smartcommerce sandbox` product was configured with recurring prices of USD 19 monthly and USD 190 yearly. Both Price IDs were saved in the ignored `server/.env` and validated via `GET /api/instructor/subscription-plans`. The sandbox Customer Portal has invoice history, payment method updates, and period-end cancellation enabled.

- Monthly and yearly test-card Checkout each produced a paid invoice and activated Premium in Laravel through signed Stripe CLI webhooks, with application data on disposable MySQL.
- Separate Stripe Test Clocks advanced each plan into its next billing cycle. Stripe produced another paid invoice for the configured amount, and Laravel advanced `paid_through_at` for both subscriptions.
- The monthly cancellation was submitted through the Customer Portal. Stripe sent an explicit `cancel_at` equal to the subscription item's period end while leaving `cancel_at_period_end` false. Laravel now recognizes either representation. A fresh signed update resynchronized the existing test subscription and verified that Premium stayed active until the paid period ended. Advancing the clock to the cancellation point confirmed `cancelled` and `is_premium: false` in Laravel and `canceled` in Stripe.
- The annual portal session opened successfully. Cancellation was scheduled via the Stripe Sandbox API, then the Test Clock was advanced to the period end. Laravel verified that Premium stayed active before the cutoff and was disabled after the cancellation event.

The regression for the portal's explicit cancellation timestamp passed. The complete SQLite suite passed 169 tests and 2,192 assertions.

## Rules

- Active approved instructors can view the catalog and start Checkout. Active instructors can read their own history and open their own portal even if approval is later withdrawn. Admins have read access across instructors. Students have no billing access.
- A second request for the same open Checkout reuses the pending record and its Stripe session. Stripe creation retries reuse the stored parameters and idempotency key. A different plan or a nonterminal subscription returns `409`. If Stripe creation is still unconfirmed after 23 hours, support must reconcile the attempt before another Checkout can start.
- Stripe is the source of subscription state. The signature, customer, subscription, original price and single subscription item are checked where applicable. The handler reads current Stripe state while the local row is locked, so a delayed older event cannot replace a newer cancellation or renewal.
- `is_premium` requires an active subscription and a confirmed paid period that has not ended. Trials, incomplete payments, and past-due payments do not grant access. A scheduled cancellation keeps eligible paid access until the earlier cancellation or paid period end. A legacy subscription without an identified paid invoice needs a Stripe lifecycle or invoice event for reconciliation.
- Full confirmed refunds suppress premium for the affected invoice. A later paid renewal can grant access again. Partial refund, dispute, and early fraud warning events appear as admin billing alerts. Staff handle disputes and fraud in Stripe. A full refund affects access for the invoice and does not cancel future billing. Use the portal or Stripe Dashboard to cancel.

## Routes

| Method | URL | Expected success |
| --- | --- | --- |
| GET | `/api/instructor/subscription-plans` | Configured plan options, `200` |
| POST | `/api/instructor/subscriptions/checkout` | New Checkout `201`, open Checkout reuse `200` |
| POST | `/api/instructor/subscriptions/portal` | Hosted portal URL, `200` |
| GET | `/api/instructor/subscriptions` | Own history, `200` |
| GET | `/api/instructor/subscriptions/{subscription}` | Own subscription detail, `200` |
| GET | `/api/admin/subscriptions` | All subscriptions and filters, `200` |
| GET | `/api/admin/subscriptions/{subscription}` | Detail with billing identifiers and alerts, `200` |
| POST | `/api/stripe/webhook` | Stripe-signed event, `204` |

## API testing examples

Use `http://localhost:8000`. For instructor and admin endpoints, initialize Sanctum with `GET /sanctum/csrf-cookie` and `POST /login` and keep the session cookies. Send `Accept: application/json` and `Origin: http://localhost:5173`. For POST requests send `Content-Type: application/json` and `X-XSRF-TOKEN` with the decoded CSRF cookie. Sign in separately as each role. [Project authentication guide](step-4-authentication.md)

### Read the catalog

`GET /api/instructor/subscription-plans` has no body. Expect `200` with the amounts configured in Stripe. For example:

```json
{"data":[{"plan":"premium_monthly","amount_minor":1900,"currency":"USD","interval":"month"},{"plan":"premium_yearly","amount_minor":19000,"currency":"USD","interval":"year"}]}
```

### Start Checkout

Send `POST /api/instructor/subscriptions/checkout` with an enabled plan.

```json
{"plan":"premium_monthly"}
```

Expect `201` with a `Location` header for the subscription detail and this response shape. Repeating the request while the Checkout is open returns `200` and the same local ID.

```json
{
  "data": {
    "id": 12,
    "plan": "premium_monthly",
    "status": "pending",
    "is_premium": false,
    "starts_at": null,
    "current_period_ends_at": null,
    "paid_through_at": null,
    "ends_at": null,
    "cancel_at_period_end": false,
    "created_at": "2026-12-17T12:00:00.000000Z"
  },
  "checkout_url": "https://checkout.stripe.com/c/pay/example"
}
```

Open the returned URL and pay with a sandbox test card such as `4242 4242 4242 4242`, a future expiration and a valid test CVC. The Checkout and invoice events must come from the Stripe sessions associated with your local record. The webhook accepts raw snapshot JSON with Stripe's `Stripe-Signature` header and returns `204`. [Stripe test cards](https://docs.stripe.com/testing)

### Read billing history

`GET /api/instructor/subscriptions/12` has no body. After Stripe confirms the invoice, expect `200`, `status=active`, `is_premium=true`, and the paid period end in `paid_through_at`. The detail response uses the same `data` fields as Checkout. `GET /api/instructor/subscriptions?status=active&per_page=15&page=1` has no body and returns `200` with items under `data[]`, `links`, and `meta`.

### Manage billing

Send `POST /api/instructor/subscriptions/portal` with `{}`. Expect `200` and a short-lived Stripe URL:

```json
{"portal_url":"https://billing.stripe.com/p/session/example"}
```

Open the portal and schedule cancellation. After the update event, check the subscription detail for `cancel_at_period_end=true` and continued eligible access until the paid period closes. Use a sandbox billing test clock for renewal testing. [Stripe Billing simulations](https://docs.stripe.com/billing/testing/test-clocks)

### Inspect subscriptions as an admin

`GET /api/admin/subscriptions?has_billing_alerts=1` returns `200` and paginates subscriptions with alerts. Both admin routes have no body. `GET /api/admin/subscriptions/12` returns the subscription detail plus `instructor_id`, `stripe_customer_id`, `stripe_subscription_id`, `stripe_price_id`, `stripe_session_id`, and `billing_alerts`. An alert identifies its type, Stripe source ID, invoice ID and recorded time.

| HTTP status | Example |
| --- | --- |
| 400 | Invalid webhook signature. |
| 401 | Missing login on an instructor or admin endpoint. |
| 403 | Attempting to read another instructor's subscription or accessing admin data without the admin role. |
| 404 | Unknown subscription record. |
| 409 | Another plan is already in Checkout, a subscription is in progress, or no customer exists for the portal. |
| 419 | Invalid or missing CSRF token for a session write. |
| 422 | Unknown plan, protected input, invalid filters, or a Stripe entity that conflicts with the local billing record. |
| 503 | Stripe configuration or a Stripe API call is unavailable. |

## Full code

The snapshots below include the new implementation, updated routing and shared webhook, configuration, and focused tests.

### `server/database/migrations/2026_12_17_000016_add_billing_tracking_to_subscriptions.php`

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::table('subscriptions', function (Blueprint $table) {
            $table->uuid('checkout_key')->nullable()->unique();
            $table->json('checkout_parameters')->nullable();
            $table->string('paid_invoice_id')->nullable();
            $table->timestamp('paid_through_at')->nullable();
            $table->json('billing_alerts')->nullable();
            $table->index(['instructor_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::table('subscriptions', function (Blueprint $table) {
            $table->dropUnique(['checkout_key']);
            $table->dropIndex(['instructor_id', 'status']);
            $table->dropColumn(['checkout_key', 'checkout_parameters', 'paid_invoice_id', 'paid_through_at', 'billing_alerts']);
        });
    }
};
```

### `server/app/Models/Subscription.php`

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Subscription extends Model
{
    use HasFactory;

    protected $fillable = [
        'instructor_id',
        'plan',
        'stripe_customer_id',
        'stripe_subscription_id',
        'stripe_price_id',
        'stripe_session_id',
        'status',
        'starts_at',
        'current_period_ends_at',
        'ends_at',
        'cancel_at_period_end',
    ];

    protected function casts(): array
    {
        return [
            'checkout_parameters' => 'array',
            'paid_through_at' => 'datetime',
            'billing_alerts' => 'array',
            'starts_at' => 'datetime',
            'current_period_ends_at' => 'datetime',
            'ends_at' => 'datetime',
            'cancel_at_period_end' => 'boolean',
        ];
    }

    public function grantsPremium(): bool
    {
        if ($this->status !== 'active' || ! $this->paid_through_at?->isFuture()
            || ($this->ends_at !== null && ! $this->ends_at->isFuture())) {
            return false;
        }

        return ! collect($this->billing_alerts)->contains(
            fn (array $alert) => $alert['type'] === 'full_refund' && $alert['invoice_id'] === $this->paid_invoice_id
        );
    }

    public function instructor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'instructor_id')->withTrashed();
    }
}
```

### `server/app/Policies/SubscriptionPolicy.php`

```php
<?php

namespace App\Policies;

use App\Models\Course;
use App\Models\Subscription;
use App\Models\User;

class SubscriptionPolicy
{
    public function bill(User $user): bool
    {
        return $user->can('teach', Course::class);
    }

    public function audit(User $user): bool
    {
        return $user->role === 'admin' && $user->status === 'active';
    }

    public function manage(User $user): bool
    {
        return $user->role === 'instructor' && $user->status === 'active';
    }

    public function view(User $user, Subscription $subscription): bool
    {
        return $this->manage($user) && $subscription->instructor_id === $user->id;
    }
}
```

### `server/app/Http/Requests/Subscription/StartSubscriptionRequest.php`

```php
<?php

namespace App\Http\Requests\Subscription;

use App\Models\Subscription;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StartSubscriptionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('bill', Subscription::class);
    }

    public function rules(): array
    {
        return [
            'plan' => ['required', Rule::in(array_keys(config('services.stripe.premium_prices')))],
            'instructor_id' => ['missing'],
            'customer' => ['missing'],
            'stripe_customer_id' => ['missing'],
            'stripe_price_id' => ['missing'],
            'price_id' => ['missing'],
            'amount' => ['missing'],
            'currency' => ['missing'],
            'status' => ['missing'],
            'success_url' => ['missing'],
            'cancel_url' => ['missing'],
        ];
    }
}
```

### `server/app/Http/Requests/Subscription/StartBillingPortalRequest.php`

```php
<?php

namespace App\Http\Requests\Subscription;

use App\Models\Subscription;
use Illuminate\Foundation\Http\FormRequest;

class StartBillingPortalRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('manage', Subscription::class);
    }

    public function rules(): array
    {
        return [
            'instructor_id' => ['missing'],
            'customer' => ['missing'],
            'stripe_customer_id' => ['missing'],
            'return_url' => ['missing'],
        ];
    }
}
```

### `server/app/Http/Requests/Subscription/IndexSubscriptionRequest.php`

```php
<?php

namespace App\Http\Requests\Subscription;

use App\Models\Subscription;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IndexSubscriptionRequest extends FormRequest
{
    public function authorize(): bool
    {
        $ability = $this->routeIs('admin.*') ? 'audit' : 'manage';

        return $this->user()->can($ability, Subscription::class);
    }

    public function rules(): array
    {
        return [
            'status' => ['sometimes', 'required', Rule::in(['pending', 'trialing', 'active', 'past_due', 'cancelled', 'expired'])],
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
            'has_billing_alerts' => $this->routeIs('admin.*') ? ['sometimes', 'boolean'] : ['missing'],
        ];
    }
}
```

### `server/app/Http/Resources/Subscription/SubscriptionResource.php`

```php
<?php

namespace App\Http\Resources\Subscription;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SubscriptionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'plan' => $this->plan,
            'status' => $this->status,
            'is_premium' => $this->grantsPremium(),
            'starts_at' => $this->starts_at?->toISOString(),
            'current_period_ends_at' => $this->current_period_ends_at?->toISOString(),
            'paid_through_at' => $this->paid_through_at?->toISOString(),
            'ends_at' => $this->ends_at?->toISOString(),
            'cancel_at_period_end' => $this->cancel_at_period_end,
            'created_at' => $this->created_at?->toISOString(),
            $this->mergeWhen($request->routeIs('admin.*'), fn () => [
                'instructor_id' => $this->instructor_id,
                'stripe_customer_id' => $this->stripe_customer_id,
                'stripe_subscription_id' => $this->stripe_subscription_id,
                'stripe_price_id' => $this->stripe_price_id,
                'stripe_session_id' => $this->stripe_session_id,
                'billing_alerts' => array_values($this->billing_alerts ?? []),
            ]),
        ];
    }
}
```

### `server/app/Http/Resources/Subscription/PremiumPlanResource.php`

```php
<?php

namespace App\Http\Resources\Subscription;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PremiumPlanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'plan' => $this->resource['plan'],
            'amount_minor' => $this->resource['amount_minor'],
            'currency' => $this->resource['currency'],
            'interval' => $this->resource['interval'],
        ];
    }
}
```

### `server/app/Http/Controllers/Subscription/SubscriptionController.php`

```php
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
```

### `server/app/Services/Subscription/InstructorBilling.php`

```php
<?php

namespace App\Services\Subscription;

use App\Models\Subscription;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Stripe\Price;

class InstructorBilling
{
    public function __construct(private StripeBilling $stripe)
    {
    }

    public function plans(): array
    {
        $plans = [];
        foreach (config('services.stripe.premium_prices') as $plan => $priceId) {
            if (! $priceId) {
                continue;
            }

            $price = $this->price($plan, $priceId);
            $plans[] = [
                'plan' => $plan,
                'amount_minor' => $price->unit_amount,
                'currency' => strtoupper($price->currency),
                'interval' => $price->recurring->interval,
            ];
        }

        return $plans;
    }

    public function start(User $instructor, string $plan): array
    {
        abort_unless(config('services.stripe.key') && config('services.stripe.webhook_secret'), 503, 'Stripe is not configured.');

        [$subscription, $created] = DB::transaction(function () use ($instructor, $plan): array {
            $instructor = User::query()->lockForUpdate()->findOrFail($instructor->id);
            Gate::forUser($instructor)->authorize('bill', Subscription::class);
            $current = $instructor->subscriptions()->whereNotIn('status', ['cancelled', 'expired'])->latest('id')
                ->lockForUpdate()->first();

            if ($current) {
                abort_unless(
                    $current->status === 'pending' && $current->checkout_key && $current->plan === $plan
                    && $current->stripe_subscription_id === null,
                    409,
                    'You already have a subscription or a checkout in progress. Open the billing portal or finish checkout.'
                );

                return [$current, false];
            }

            $priceId = config('services.stripe.premium_prices.'.$plan);
            abort_unless(is_string($priceId) && $priceId !== '', 422, 'This premium plan is unavailable.');
            $this->price($plan, $priceId);

            return [$this->reserve($instructor, $plan, $priceId), true];
        });

        if (! $subscription->stripe_session_id) {
            abort_if($subscription->created_at->lte(now()->subHours(23)), 409, 'Checkout requires reconciliation. Contact support.');
        }

        $session = $subscription->stripe_session_id
            ? $this->stripe->checkoutSession($subscription->stripe_session_id)
            : $this->stripe->checkout($subscription->checkout_parameters, $subscription->checkout_key);

        $subscription = DB::transaction(function () use ($subscription, $session): Subscription {
            $subscription = Subscription::query()->lockForUpdate()->findOrFail($subscription->id);
            abort_unless(
                is_string($session->id) && $session->id !== ''
                && ($subscription->stripe_session_id === null || $subscription->stripe_session_id === $session->id),
                502,
                'Stripe returned an unexpected Checkout session.'
            );

            $subscription->stripe_session_id = $session->id;
            if ($session->status === 'expired' && $subscription->status === 'pending' && $subscription->stripe_subscription_id === null) {
                $subscription->status = 'expired';
                $subscription->ends_at = now();
            }
            $subscription->save();

            return $subscription;
        });

        abort_if($subscription->status === 'expired', 409, 'Checkout expired. Start a new checkout.');
        abort_unless(
            $subscription->status === 'pending' && $subscription->stripe_subscription_id === null
            && $session->status === 'open' && is_string($session->url) && $session->url !== '',
            409,
            'Checkout is awaiting billing confirmation. Check your subscription history.'
        );

        return [$subscription, $session->url, $created];
    }

    public function portal(User $instructor): string
    {
        $customer = $instructor->subscriptions()->whereNotNull('stripe_customer_id')
            ->latest('id')->value('stripe_customer_id');
        abort_unless($customer, 409, 'Complete subscription Checkout before opening the billing portal.');

        return $this->stripe->portal($customer, rtrim(config('app.frontend_url'), '/').'/instructor/billing');
    }

    private function price(string $plan, string $priceId): Price
    {
        $price = $this->stripe->price($priceId);
        $interval = $plan === 'premium_monthly' ? 'month' : 'year';

        abort_unless(
            $price->active && $price->type === 'recurring' && $price->billing_scheme === 'per_unit'
            && ($price->recurring->interval ?? null) === $interval
            && ($price->recurring->interval_count ?? null) === 1
            && ($price->recurring->usage_type ?? null) === 'licensed'
            && is_int($price->unit_amount) && $price->unit_amount > 0,
            503,
            'The configured Stripe price is not a valid premium plan.'
        );

        return $price;
    }

    private function reserve(User $instructor, string $plan, string $priceId): Subscription
    {
        $customer = $instructor->subscriptions()->whereNotNull('stripe_customer_id')
            ->latest('id')->value('stripe_customer_id');
        $subscription = $instructor->subscriptions()->create([
            'plan' => $plan,
            'status' => 'pending',
            'stripe_price_id' => $priceId,
            'stripe_customer_id' => $customer,
        ]);
        $key = (string) Str::uuid();
        $metadata = ['trenedu_subscription' => $key];
        $returnUrl = rtrim(config('app.frontend_url'), '/').'/instructor/billing';

        $subscription->checkout_key = $key;
        $subscription->checkout_parameters = [
            'mode' => 'subscription',
            'client_reference_id' => (string) $subscription->id,
            'integration_identifier' => 'trenedu-premium-rnakhvfd',
            'success_url' => $returnUrl.'?checkout=success',
            'cancel_url' => $returnUrl.'?checkout=cancelled',
            'line_items' => [['price' => $priceId, 'quantity' => 1]],
            'metadata' => $metadata,
            'subscription_data' => ['metadata' => $metadata],
        ];
        if ($customer) {
            $subscription->checkout_parameters = $subscription->checkout_parameters + ['customer' => $customer];
        }
        $subscription->save();

        return $subscription;
    }
}
```

### `server/app/Services/Subscription/StripeBilling.php`

```php
<?php

namespace App\Services\Subscription;

use Stripe\Checkout\Session;
use Stripe\Price;
use Stripe\StripeClient;
use Stripe\Subscription;

class StripeBilling
{
    public function price(string $id): Price
    {
        return $this->client()->prices->retrieve($id);
    }

    public function checkout(array $parameters, string $key): Session
    {
        return $this->client()->checkout->sessions->create($parameters, ['idempotency_key' => $key]);
    }

    public function checkoutSession(string $id): Session
    {
        return $this->client()->checkout->sessions->retrieve($id);
    }

    public function portal(string $customer, string $returnUrl): string
    {
        return $this->client()->billingPortal->sessions->create([
            'customer' => $customer,
            'return_url' => $returnUrl,
        ])->url;
    }

    public function subscription(string $id): Subscription
    {
        return $this->client()->subscriptions->retrieve($id, ['expand' => ['latest_invoice']]);
    }

    public function invoicesForPayment(string $paymentId): iterable
    {
        $client = $this->client();
        $payments = $client->invoicePayments->all([
            'payment' => ['type' => 'payment_intent', 'payment_intent' => $paymentId],
            'status' => 'paid',
            'limit' => 100,
        ]);

        foreach ($payments->autoPagingIterator() as $payment) {
            yield $client->invoices->retrieve($payment->invoice);
        }
    }

    public function paymentForCharge(string $chargeId): ?string
    {
        return $this->client()->charges->retrieve($chargeId)->payment_intent;
    }

    public function chargeFullyRefunded(string $chargeId): bool
    {
        $client = $this->client();
        $charge = $client->charges->retrieve($chargeId);
        if (! $charge->refunded || $charge->amount_captured <= 0) {
            return false;
        }

        $total = 0;
        foreach ($client->refunds->all(['charge' => $chargeId, 'limit' => 100])->autoPagingIterator() as $refund) {
            if ($refund->status === 'succeeded') {
                $total += $refund->amount;
            }
        }

        return $total >= $charge->amount_captured;
    }

    private function client(): StripeClient
    {
        $key = config('services.stripe.key');
        abort_unless(is_string($key) && $key !== '', 503, 'Stripe is not configured.');

        return new StripeClient($key);
    }
}
```

### `server/app/Services/Subscription/StripeSubscriptionEvents.php`

```php
<?php

namespace App\Services\Subscription;

use App\Models\Subscription;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Stripe\Event;
use Stripe\StripeObject;
use Stripe\Subscription as RemoteSubscription;

class StripeSubscriptionEvents
{
    public function __construct(private StripeBilling $stripe)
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
                if ($object->mode === 'subscription') {
                    $this->checkout($object);
                }
                break;
            case 'customer.subscription.created':
            case 'customer.subscription.updated':
            case 'customer.subscription.deleted':
            case 'customer.subscription.paused':
            case 'customer.subscription.resumed':
                $key = $object->metadata->trenedu_subscription ?? null;
                $local = $this->findSubscription($object->id, $key);
                if ($local) {
                    $this->sync($local, $object->id);
                }
                break;
            case 'invoice.paid':
            case 'invoice.payment_failed':
                $subscriptionId = $this->invoiceSubscriptionId($object);
                if ($subscriptionId !== null) {
                    $this->syncInvoice($object, $subscriptionId);
                }
                break;
            case 'charge.refunded':
            case 'refund.updated':
            case 'charge.dispute.created':
            case 'radar.early_fraud_warning.created':
                $this->billingRisk($event->type, $object);
                break;
        }
    }

    private function checkout(StripeObject $session): void
    {
        $local = Subscription::query()->where('stripe_session_id', $session->id)->first()
            ?? $this->findSubscription($session->subscription, $session->metadata->trenedu_subscription ?? null);
        if (! $local) {
            return;
        }

        abort_unless($session->client_reference_id === (string) $local->id, 422, 'Checkout does not match the subscription.');

        if (is_string($session->subscription) && $session->subscription !== '') {
            $this->sync($local, $session->subscription, $session);

            return;
        }

        if ($session->status === 'expired') {
            DB::transaction(function () use ($local, $session): void {
                $local = Subscription::query()->lockForUpdate()->findOrFail($local->id);
                $this->checkSession($local, $session);
                if ($local->status === 'pending' && $local->stripe_subscription_id === null) {
                    $local->stripe_session_id = $session->id;
                    $local->status = 'expired';
                    $local->ends_at = now();
                    $local->save();
                }
            });
        }
    }

    private function syncInvoice(StripeObject $invoice, string $subscriptionId, ?array $alert = null): void
    {
        $key = $invoice->parent->subscription_details->metadata->trenedu_subscription ?? null;
        $local = $this->findSubscription($subscriptionId, $key);
        if (! $local && $alert !== null) {
            // Risk can arrive before Checkout or a lifecycle event binds the subscription ID.
            $remote = $this->stripe->subscription($subscriptionId);
            $local = $this->findSubscription($subscriptionId, $remote->metadata->trenedu_subscription ?? null);
        }

        if ($local) {
            $this->sync($local, $subscriptionId, alert: $alert, eventInvoice: $invoice);
        }
    }

    private function sync(
        Subscription $local,
        string $subscriptionId,
        ?StripeObject $session = null,
        ?array $alert = null,
        ?StripeObject $eventInvoice = null
    ): void {
        DB::transaction(function () use ($local, $subscriptionId, $session, $alert, $eventInvoice): void {
            $local = Subscription::query()->lockForUpdate()->findOrFail($local->id);

            // Read under the row lock so out-of-order deliveries cannot overwrite newer billing state.
            $remote = $this->stripe->subscription($subscriptionId);
            $this->checkSubscription($local, $remote, $subscriptionId);
            if ($session) {
                $this->checkSession($local, $session);
                abort_unless($session->customer === $remote->customer, 422, 'Checkout customer does not match.');
                $local->stripe_session_id = $session->id;
            }

            $local->stripe_customer_id = $remote->customer;
            $local->stripe_subscription_id = $remote->id;
            $local->status = match ($remote->status) {
                'active', 'trialing' => $remote->status,
                'past_due', 'unpaid', 'paused' => 'past_due',
                'canceled' => 'cancelled',
                'incomplete_expired' => 'expired',
                default => 'pending',
            };
            $local->starts_at = $this->timestamp($remote->start_date);
            $local->ends_at = $this->timestamp($remote->ended_at ?? $remote->cancel_at ?? null);
            $local->cancel_at_period_end = (bool) $remote->cancel_at_period_end;

            $items = $remote->items->data ?? [];
            $item = count($items) === 1 && ($items[0]->price->id ?? null) === $local->stripe_price_id
                && $local->stripe_price_id !== null && ($items[0]->quantity ?? null) === 1 ? $items[0] : null;
            $local->current_period_ends_at = $this->timestamp($item?->current_period_end);
            if (! $item) {
                $local->paid_through_at = null;
                $local->paid_invoice_id = null;
            } elseif ($local->status === 'active') {
                $this->applyPaidInvoice($local, $remote->latest_invoice, $item);
                if ($eventInvoice !== null && $eventInvoice->id !== ($remote->latest_invoice->id ?? null)) {
                    $this->applyPaidInvoice($local, $eventInvoice, $item);
                }
            }

            if ($alert !== null) {
                $alerts = $local->billing_alerts ?? [];
                $alertKey = $alert['source_id'].'/'.$alert['invoice_id'];
                $existing = $alerts[$alertKey] ?? null;
                if ($existing === null || ($existing['type'] !== 'full_refund' && $alert['type'] === 'full_refund')) {
                    $alerts[$alertKey] = $alert;
                    $local->billing_alerts = $alerts;
                }
            }

            $local->save();
        });
    }

    private function applyPaidInvoice(Subscription $local, mixed $invoice, StripeObject $item): void
    {
        if (! $invoice instanceof StripeObject || $invoice->status !== 'paid'
            || $this->invoiceSubscriptionId($invoice) !== $local->stripe_subscription_id
            || $invoice->customer !== $local->stripe_customer_id) {
            return;
        }

        foreach ($invoice->lines->data ?? [] as $line) {
            $parent = $line->parent->subscription_item_details ?? null;
            if (($parent->subscription_item ?? null) !== $item->id || ($parent->proration ?? true)
                || ($line->pricing->price_details->price ?? null) !== $local->stripe_price_id) {
                continue;
            }

            $periodEnd = $this->timestamp($line->period->end ?? null);
            if ($periodEnd !== null && ($local->paid_through_at === null || $periodEnd->gte($local->paid_through_at))) {
                $local->paid_through_at = $periodEnd;
                $local->paid_invoice_id = $invoice->id;
            }
        }
    }

    private function billingRisk(string $event, StripeObject $object): void
    {
        if ($event === 'refund.updated' && $object->status !== 'succeeded') {
            return;
        }

        $isRefund = in_array($event, ['charge.refunded', 'refund.updated'], true);
        $charge = $event === 'charge.refunded' ? $object->id : ($object->charge ?? null);
        $payment = $object->payment_intent ?? null;
        if (! is_string($payment) && is_string($charge)) {
            $payment = $this->stripe->paymentForCharge($charge);
        }
        if (! is_string($payment) || ! is_string($charge)) {
            return;
        }

        $kind = match ($event) {
            'charge.dispute.created' => 'dispute',
            'radar.early_fraud_warning.created' => 'fraud_warning',
            default => 'refund',
        };
        $checkedRefund = false;
        foreach ($this->stripe->invoicesForPayment($payment) as $invoice) {
            $subscriptionId = $this->invoiceSubscriptionId($invoice);
            if ($subscriptionId === null) {
                continue;
            }
            if ($isRefund && ! $checkedRefund) {
                $kind = $this->stripe->chargeFullyRefunded($charge) ? 'full_refund' : 'refund';
                $checkedRefund = true;
            }

            $this->syncInvoice($invoice, $subscriptionId, [
                'type' => $kind,
                'source_id' => $isRefund ? $charge : $object->id,
                'invoice_id' => $invoice->id,
                'recorded_at' => now()->toISOString(),
            ]);
        }
    }

    private function checkSubscription(Subscription $local, RemoteSubscription $remote, string $id): void
    {
        abort_unless(
            $remote->id === $id && ($local->stripe_subscription_id === $id
                || ($local->stripe_subscription_id === null && $local->checkout_key !== null
                    && ($remote->metadata->trenedu_subscription ?? null) === $local->checkout_key))
            && is_string($remote->customer) && $remote->customer !== ''
            && ($local->stripe_customer_id === null || $local->stripe_customer_id === $remote->customer),
            422,
            'Stripe subscription does not match the billing record.'
        );
    }

    private function checkSession(Subscription $local, StripeObject $session): void
    {
        abort_unless(
            is_string($session->id) && $session->id !== ''
            && ($local->stripe_session_id === $session->id
                || ($local->stripe_session_id === null && $local->checkout_key !== null
                    && ($session->metadata->trenedu_subscription ?? null) === $local->checkout_key)),
            422,
            'Stripe Checkout session does not match the billing record.'
        );
    }

    private function findSubscription(mixed $id, mixed $key): ?Subscription
    {
        $local = is_string($id) && $id !== '' ? Subscription::query()->where('stripe_subscription_id', $id)->first() : null;

        return $local ?? (is_string($key) && $key !== '' ? Subscription::query()->where('checkout_key', $key)->first() : null);
    }

    private function invoiceSubscriptionId(StripeObject $invoice): ?string
    {
        $id = $invoice->parent->subscription_details->subscription ?? null;

        return ($invoice->parent->type ?? null) === 'subscription_details' && is_string($id) ? $id : null;
    }

    private function timestamp(mixed $value): ?CarbonImmutable
    {
        return is_int($value) && $value > 0 ? CarbonImmutable::createFromTimestampUTC($value) : null;
    }
}
```

### `server/app/Http/Controllers/Billing/StripeWebhookController.php`

```php
<?php

namespace App\Http\Controllers\Billing;

use App\Http\Controllers\Controller;
use App\Services\Order\StripeOrderEvents;
use App\Services\Subscription\StripeSubscriptionEvents;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Stripe\Exception\ApiErrorException;
use Stripe\Exception\SignatureVerificationException;
use Stripe\Webhook;
use UnexpectedValueException;

class StripeWebhookController extends Controller
{
    public function __invoke(Request $request, StripeOrderEvents $orders, StripeSubscriptionEvents $subscriptions): Response
    {
        $secret = config('services.stripe.webhook_secret');
        abort_unless(is_string($secret) && $secret !== '', 503, 'Stripe webhook is not configured.');

        try {
            $event = Webhook::constructEvent($request->getContent(), $request->header('Stripe-Signature', ''), $secret);
        } catch (UnexpectedValueException | SignatureVerificationException) {
            abort(400, 'Invalid Stripe webhook.');
        }

        try {
            $orders->handle($event);
            $subscriptions->handle($event);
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

### `server/routes/api.php`

```php
<?php

use App\Http\Controllers\Auth\CurrentUserController;
use App\Http\Controllers\Billing\StripeWebhookController;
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
use App\Http\Controllers\Subscription\SubscriptionController;

Route::prefix('instructor')->name('instructor.')->group(function () {
    Route::get('subscription-plans', [SubscriptionController::class, 'plans'])->name('subscription-plans.index');
    Route::post('subscriptions/checkout', [SubscriptionController::class, 'checkout'])->name('subscriptions.checkout');
    Route::post('subscriptions/portal', [SubscriptionController::class, 'portal'])->name('subscriptions.portal');
    Route::get('subscriptions', [SubscriptionController::class, 'mine'])->name('subscriptions.index');
    Route::get('subscriptions/{subscription}', [SubscriptionController::class, 'showMine'])->name('subscriptions.show');
});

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
use App\Http\Controllers\Subscription\SubscriptionController;

Route::prefix('admin')->name('admin.')->middleware('admin')->group(function () {
    Route::apiResource('subscriptions', SubscriptionController::class)->only(['index', 'show']);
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
        'premium_prices' => [
            'premium_monthly' => env('STRIPE_PREMIUM_MONTHLY_PRICE'),
            'premium_yearly' => env('STRIPE_PREMIUM_YEARLY_PRICE'),
        ],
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

### `server/tests/Feature/Subscription/InstructorSubscriptionTest.php`

```php
<?php

namespace Tests\Feature\Subscription;

use App\Models\Subscription;
use App\Models\User;
use App\Services\Subscription\StripeBilling;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Stripe\Checkout\Session;
use Stripe\Invoice;
use Stripe\Price;
use Stripe\Subscription as RemoteSubscription;
use Tests\TestCase;

class InstructorSubscriptionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'services.stripe.key' => 'test-fixture',
            'services.stripe.webhook_secret' => 'subscription-signing-fixture',
            'services.stripe.premium_prices' => ['premium_monthly' => 'price_monthly', 'premium_yearly' => null],
        ]);
    }

    public function test_checkout_uses_configured_price_and_reuses_a_pending_session(): void
    {
        $instructor = $this->instructor();
        $url = '/api/instructor/subscriptions/checkout';
        $this->postJson($url, ['plan' => 'premium_monthly'])->assertUnauthorized();
        $this->signInAs(User::factory()->create())->postJson($url, ['plan' => 'premium_monthly'])->assertForbidden();
        $this->signInAs($instructor)->postJson($url, ['plan' => 'premium_yearly'])->assertUnprocessable();
        $this->postJson($url, ['plan' => 'premium_monthly', 'stripe_price_id' => 'price_injected'])
            ->assertUnprocessable()->assertJsonValidationErrors('stripe_price_id');

        $price = Price::constructFrom([
            'active' => true, 'type' => 'recurring', 'billing_scheme' => 'per_unit', 'unit_amount' => 1900,
            'currency' => 'usd', 'recurring' => ['interval' => 'month', 'interval_count' => 1, 'usage_type' => 'licensed'],
        ]);
        $session = Session::constructFrom(['id' => 'cs_premium', 'status' => 'open', 'url' => 'https://checkout.stripe.com/premium']);
        $mock = $this->mock(StripeBilling::class);
        $mock->shouldReceive('price')->with('price_monthly')->twice()->andReturn($price);
        $mock->shouldReceive('checkout')->once()->withArgs(
            fn (array $params, string $key) =>
            $params['mode'] === 'subscription' && $params['line_items'] === [['price' => 'price_monthly', 'quantity' => 1]]
            && $params['subscription_data']['metadata']['trenedu_subscription'] === $key
        )->andReturn($session);
        $mock->shouldReceive('checkoutSession')->once()->with('cs_premium')->andReturn($session);

        $this->getJson('/api/instructor/subscription-plans')->assertOk()->assertJsonPath('data.0.amount_minor', 1900)
            ->assertJsonCount(1, 'data');
        $this->postJson($url, ['plan' => 'premium_monthly'])->assertCreated()
            ->assertJsonPath('data.is_premium', false)->assertJsonPath('checkout_url', $session->url);
        $this->postJson($url, ['plan' => 'premium_monthly'])->assertOk();
        $this->postJson($url, ['plan' => 'premium_yearly'])->assertConflict();
        $this->assertDatabaseCount('subscriptions', 1);
    }

    public function test_paid_invoice_renews_access_and_older_event_cannot_restore_cancelled_subscription(): void
    {
        $local = $this->pending($this->instructor());
        $firstEnd = now()->addMonth()->timestamp;
        $renewedEnd = now()->addMonths(2)->timestamp;
        $open = $this->invoice($local, 'in_first', $firstEnd, 'open');
        $paid = $this->invoice($local, 'in_first', $firstEnd);
        $renewed = $this->invoice($local, 'in_renewal', $renewedEnd);
        $mock = $this->mock(StripeBilling::class);
        $mock->shouldReceive('subscription')->with('sub_premium')->times(6)->andReturn(
            $this->remote($local, $open),
            $this->remote($local, $paid),
            $this->remote($local, $renewed, 'past_due'),
            $this->remote($local, $renewed, 'active', true),
            $this->remote($local, $renewed, 'canceled'),
            $this->remote($local, $renewed, 'canceled'),
        );
        $this->webhook('checkout.session.completed', $this->checkoutEvent($local), false)->assertBadRequest();
        $this->webhook('checkout.session.completed', $this->checkoutEvent($local))->assertNoContent();
        $this->assertFalse($local->fresh()->grantsPremium());
        $this->webhook('invoice.paid', $paid)->assertNoContent();
        $this->assertTrue($local->fresh()->grantsPremium());
        $this->assertSame($firstEnd, $local->fresh()->paid_through_at->timestamp);
        $this->webhook('invoice.payment_failed', $this->invoice($local, 'in_renewal', $renewedEnd, 'open'))->assertNoContent();
        $this->assertFalse($local->fresh()->grantsPremium());
        $this->webhook('invoice.paid', $renewed)->assertNoContent();
        $this->assertTrue($local->fresh()->grantsPremium());
        $this->assertTrue($local->fresh()->cancel_at_period_end);
        $this->assertSame($renewedEnd, $local->fresh()->paid_through_at->timestamp);
        $this->webhook('customer.subscription.deleted', ['id' => 'sub_premium'])->assertNoContent();
        $this->webhook('invoice.paid', $paid)->assertNoContent();
        $this->assertSame('cancelled', $local->fresh()->status);
        $this->assertFalse($local->fresh()->grantsPremium());
    }

    public function test_paid_invoice_before_checkout_can_bind_subscription_and_full_refund_removes_premium(): void
    {
        $instructor = $this->instructor();
        $local = $this->pending($instructor);
        $paid = $this->invoice($local, 'in_first', now()->addMonth()->timestamp);
        $mock = $this->mock(StripeBilling::class);
        $mock->shouldReceive('subscription')->with('sub_premium')->times(4)->andReturn($this->remote($local, $paid));
        $mock->shouldReceive('invoicesForPayment')->with('pi_invoice')->times(3)->andReturn([Invoice::constructFrom($paid)]);
        $mock->shouldReceive('chargeFullyRefunded')->with('ch_invoice')->twice()->andReturn(false, true);
        $this->webhook('invoice.paid', $paid)->assertNoContent();
        $this->assertSame('sub_premium', $local->fresh()->stripe_subscription_id);
        $this->assertTrue($local->fresh()->grantsPremium());
        $this->webhook('charge.dispute.created', ['id' => 'dp_invoice', 'charge' => 'ch_invoice', 'payment_intent' => 'pi_invoice'])
            ->assertNoContent();
        $this->assertTrue($local->fresh()->grantsPremium());

        $charge = ['id' => 'ch_invoice', 'payment_intent' => 'pi_invoice'];
        $this->webhook('charge.refunded', $charge)->assertNoContent();
        $this->assertTrue($local->fresh()->grantsPremium());
        $this->webhook('charge.refunded', $charge)->assertNoContent();
        $this->assertFalse($local->fresh()->grantsPremium());
        $this->signInAs(User::factory()->create(['role' => 'admin']))->getJson('/api/admin/subscriptions?has_billing_alerts=1')
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonCount(2, 'data.0.billing_alerts');
    }

    public function test_portal_and_reads_are_private_and_admin_reads_include_stripe_identifiers(): void
    {
        $owner = $this->instructor();
        $local = $this->pending($owner);
        $local->update(['stripe_customer_id' => 'cus_premium']);
        $url = "/api/instructor/subscriptions/{$local->id}";
        $this->signInAs($this->instructor())->getJson($url)->assertForbidden();
        $this->postJson('/api/instructor/subscriptions/portal')->assertConflict();

        $owner->instructorProfile()->update(['approval_status' => 'pending']);
        $this->signInAs($owner)->getJson($url)->assertOk()->assertJsonMissingPath('data.stripe_customer_id');
        $this->getJson('/api/instructor/subscriptions?status=pending')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/admin/subscriptions')->assertForbidden();
        $this->postJson('/api/instructor/subscriptions/portal', ['customer' => 'cus_other'])->assertUnprocessable();
        $this->mock(StripeBilling::class)->shouldReceive('portal')->once()
            ->with('cus_premium', 'http://localhost:5173/instructor/billing')->andReturn('https://billing.stripe.com/session/example');
        $this->postJson('/api/instructor/subscriptions/portal')->assertOk()
            ->assertJsonPath('portal_url', 'https://billing.stripe.com/session/example');

        $this->signInAs(User::factory()->create(['role' => 'admin']))->getJson("/api/admin/subscriptions/{$local->id}")
            ->assertOk()->assertJsonPath('data.stripe_customer_id', 'cus_premium')
            ->assertJsonPath('data.instructor_id', $owner->id);
        $this->getJson('/api/admin/subscriptions?status=bad')->assertUnprocessable();
    }

    public function test_expired_checkout_can_be_replaced_without_granting_access(): void
    {
        $local = $this->pending($this->instructor());
        $session = $this->checkoutEvent($local);
        $session['status'] = 'expired';
        $session['subscription'] = null;
        $this->webhook('checkout.session.expired', $session)->assertNoContent();
        $this->assertSame('expired', $local->fresh()->status);
        $this->assertFalse($local->fresh()->grantsPremium());
    }

    private function webhook(string $type, array $object, bool $valid = true): TestResponse
    {
        $body = json_encode(['id' => 'evt_fixture', 'object' => 'event', 'type' => $type, 'data' => ['object' => $object]], JSON_THROW_ON_ERROR);
        $time = time();
        $signature = hash_hmac('sha256', "$time.$body", $valid ? 'subscription-signing-fixture' : 'wrong');

        return $this->call('POST', '/api/stripe/webhook', [], [], [], [
            'CONTENT_TYPE' => 'application/json', 'HTTP_STRIPE_SIGNATURE' => "t=$time,v1=$signature",
        ], $body);
    }

    private function checkoutEvent(Subscription $local): array
    {
        return [
            'id' => 'cs_premium', 'object' => 'checkout.session', 'mode' => 'subscription', 'status' => 'complete',
            'client_reference_id' => (string) $local->id, 'customer' => 'cus_premium', 'subscription' => 'sub_premium',
            'metadata' => ['trenedu_subscription' => $local->checkout_key],
        ];
    }

    private function invoice(Subscription $local, string $id, int $end, string $status = 'paid'): array
    {
        return [
            'id' => $id, 'object' => 'invoice', 'customer' => 'cus_premium', 'status' => $status,
            'parent' => ['type' => 'subscription_details', 'subscription_details' => [
                'subscription' => 'sub_premium', 'metadata' => ['trenedu_subscription' => $local->checkout_key],
            ]],
            'lines' => ['data' => [[
                'parent' => ['subscription_item_details' => ['subscription_item' => 'si_premium', 'proration' => false]],
                'pricing' => ['price_details' => ['price' => 'price_monthly']],
                'period' => ['end' => $end],
            ]]],
        ];
    }

    private function remote(Subscription $local, array $invoice, string $status = 'active', bool $cancel = false): RemoteSubscription
    {
        return RemoteSubscription::constructFrom([
            'id' => 'sub_premium', 'customer' => 'cus_premium', 'status' => $status,
            'metadata' => ['trenedu_subscription' => $local->checkout_key],
            'latest_invoice' => $invoice, 'start_date' => now()->timestamp,
            'cancel_at_period_end' => $cancel,
            'ended_at' => $status === 'canceled' ? now()->timestamp : null,
            'items' => ['data' => [[
                'id' => 'si_premium', 'price' => ['id' => 'price_monthly'],
                'quantity' => 1, 'current_period_end' => $invoice['lines']['data'][0]['period']['end'],
            ]]],
        ]);
    }

    private function pending(User $instructor): Subscription
    {
        $local = $instructor->subscriptions()->create(['plan' => 'premium_monthly', 'stripe_price_id' => 'price_monthly']);
        $local->checkout_key = 'a53a0821-bc40-43bb-b3d6-a61c1bcb8d81';
        $local->save();

        return $local;
    }

    private function instructor(): User
    {
        $instructor = User::factory()->create(['role' => 'instructor']);
        $instructor->instructorProfile()->create(['approval_status' => 'approved']);

        return $instructor;
    }

    private function signInAs(User $user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->actingAs($user, 'web');
    }
}
```
