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

        $session = Session::constructFrom(['id' => 'cs_premium', 'status' => 'open', 'url' => 'https://checkout.stripe.com/premium']);
        $mock = $this->mock(StripeBilling::class);
        $mock->shouldReceive('price')->with('price_monthly')->twice()->andReturn($this->monthlyPrice());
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
        $instructor = $this->instructor();
        $mock = $this->mock(StripeBilling::class);
        $mock->shouldReceive('price')->with('price_monthly')->once()->andReturn($this->monthlyPrice());
        $mock->shouldReceive('checkout')->once()->andReturn(Session::constructFrom([
            'id' => 'cs_premium', 'status' => 'open', 'url' => 'https://checkout.stripe.com/premium',
        ]));
        $this->signInAs($instructor)->postJson('/api/instructor/subscriptions/checkout', ['plan' => 'premium_monthly'])
            ->assertCreated()->assertJsonPath('data.is_premium', false);
        $local = Subscription::query()->sole();
        $firstEnd = now()->addMonth()->timestamp;
        $renewedEnd = now()->addMonths(2)->timestamp;
        $open = $this->invoice($local, 'in_first', $firstEnd, 'open');
        $paid = $this->invoice($local, 'in_first', $firstEnd);
        $renewed = $this->invoice($local, 'in_renewal', $renewedEnd);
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
        $this->getJson("/api/instructor/subscriptions/{$local->id}")->assertOk()->assertJsonPath('data.is_premium', true);
        $this->assertTrue($local->fresh()->cancel_at_period_end);
        $this->assertSame($renewedEnd, $local->fresh()->paid_through_at->timestamp);
        $this->webhook('customer.subscription.deleted', ['id' => 'sub_premium'])->assertNoContent();
        $this->webhook('invoice.paid', $paid)->assertNoContent();
        $this->assertSame('cancelled', $local->fresh()->status);
        $this->assertFalse($local->fresh()->grantsPremium());
        $this->getJson("/api/instructor/subscriptions/{$local->id}")->assertOk()->assertJsonPath('data.is_premium', false);
    }

    public function test_portal_cancellation_at_the_item_period_end_is_reported_as_scheduled(): void
    {
        $instructor = $this->instructor();
        $local = $this->pending($instructor);
        $end = now()->addMonth()->timestamp;
        $remote = $this->remote($local, $this->invoice($local, 'in_paid', $end));
        $remote->cancel_at = $end;
        $this->mock(StripeBilling::class)->shouldReceive('subscription')->with('sub_premium')->once()->andReturn($remote);

        $this->webhook('customer.subscription.updated', [
            'id' => 'sub_premium', 'metadata' => ['trenedu_subscription' => $local->checkout_key],
        ])->assertNoContent();
        $this->signInAs($instructor)->getJson("/api/instructor/subscriptions/{$local->id}")
            ->assertOk()->assertJsonPath('data.cancel_at_period_end', true)->assertJsonPath('data.is_premium', true);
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

    private function monthlyPrice(): Price
    {
        return Price::constructFrom([
            'active' => true, 'type' => 'recurring', 'billing_scheme' => 'per_unit', 'unit_amount' => 1900,
            'currency' => 'usd', 'recurring' => ['interval' => 'month', 'interval_count' => 1, 'usage_type' => 'licensed'],
        ]);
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
