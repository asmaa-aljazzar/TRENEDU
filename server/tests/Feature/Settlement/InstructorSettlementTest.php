<?php

namespace Tests\Feature\Settlement;

use App\Models\Course;
use App\Models\InstructorSettlement;
use App\Models\InstructorStripeAccount;
use App\Models\Order;
use App\Models\User;
use App\Services\Order\StripeCheckout;
use App\Services\Settlement\StripeConnect;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Stripe\Account;
use Stripe\Checkout\Session;
use Stripe\Exception\ApiConnectionException;
use Stripe\Transfer;
use Tests\TestCase;

class InstructorSettlementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.stripe.key' => 'sk_test_fixture', 'services.stripe.webhook_secret' => 'whsec_fixture',
            'services.stripe.connect_enabled' => true, 'services.stripe.connect_country' => 'US',
            'services.stripe.settlement_hold_hours' => 24]);
    }

    public function test_onboarding_is_scoped_and_reuses_the_connected_account(): void
    {
        $url = '/api/instructor/payout-account';
        $this->postJson($url.'/onboarding')->assertUnauthorized();
        $this->signIn(User::factory()->create());
        $this->postJson($url.'/onboarding')->assertForbidden();
        $owner = User::factory()->approvedInstructor()->create();
        $this->signIn($owner);
        $this->getJson($url)->assertOk()->assertJsonPath('data.connected', false);
        $stripe = $this->mock(StripeConnect::class);
        $stripe->shouldReceive('createAccount')->once()->withArgs(fn ($row) => $row->instructor_id === $owner->id && $row->country === 'US')
            ->andReturn(Account::constructFrom(['id' => 'acct_owner']));
        $stripe->shouldReceive('onboardingLink')->twice()->with('acct_owner')->andReturn('https://connect.stripe.com/example');
        $stripe->shouldReceive('accountReady')->once()->with('acct_owner')->andReturnTrue();
        $this->postJson($url.'/onboarding')->assertOk()->assertJsonPath('data.url', 'https://connect.stripe.com/example');
        $this->postJson($url.'/onboarding')->assertOk();
        $this->getJson($url)->assertOk()->assertJsonPath('data.ready', true);
        $this->assertDatabaseCount('instructor_stripe_accounts', 1);
    }

    public function test_paid_checkout_releases_once_and_partial_and_full_refunds_reverse_the_share(): void
    {
        [$order, $course] = $this->checkout();
        $group = 'trenedu-settlement-'.$order->checkout_key;
        $this->pay($order)->assertNoContent();
        $this->pay($order)->assertNoContent();
        $settlement = InstructorSettlement::query()->sole();
        $this->assertSame($course->instructor_id, $settlement->instructor_id);
        $this->assertSame('pending', $settlement->status);

        $connect = $this->mock(StripeConnect::class);
        $this->artisan('settlements:run')->assertSuccessful();
        $this->travel(25)->hours();
        $connect->shouldReceive('payment')->with('pi_order')->times(2)->andReturn($this->payment());
        $this->artisan('settlements:run')->assertSuccessful();
        $this->assertSame('awaiting_payout_account', $settlement->fresh()->reason);
        $this->account($course);
        $this->travel(16)->minutes();
        $connect->shouldReceive('payment')->with('pi_order')->once()->andReturn($this->payment());
        $connect->shouldReceive('accountReady')->with('acct_owner')->twice()->andReturnTrue();
        $connect->shouldReceive('findTransfer')->with($group)->once()->andReturnNull();
        $connect->shouldReceive('transfer')->once()->with([
            'amount' => 800, 'currency' => 'usd', 'source_transaction' => 'ch_order', 'destination' => 'acct_owner',
            'transfer_group' => $group, 'metadata' => ['trenedu_order' => (string) $order->id],
        ], $group)->andReturn($this->transfer($group));
        $this->artisan('settlements:run')->assertSuccessful();
        $this->artisan('settlements:run')->assertSuccessful();
        $this->assertSame('transferred', $settlement->fresh()->status);

        $checkout = app(StripeCheckout::class);
        $checkout->shouldReceive('refundedPayment')->with('pi_order')->twice()->andReturn(
            $this->refundData($order, 250),
            $this->refundData($order, 1000)
        );
        $this->refund()->assertNoContent();
        $connect->shouldReceive('payment')->with('pi_order')->once()->andReturn($this->payment(250));
        $connect->shouldReceive('retrieveTransfer')->with('tr_order')->once()->andReturn($this->transfer($group));
        $connect->shouldReceive('reverse')->with('tr_order', 200, 200)->once();
        $this->artisan('settlements:run')->assertSuccessful();
        $this->assertSame(200, $settlement->fresh()->reversed_amount);
        $this->assertSame('active', $order->enrollment()->sole()->status);

        $this->refund()->assertNoContent();
        $connect->shouldReceive('payment')->with('pi_order')->once()->andReturn($this->payment(1000));
        $connect->shouldReceive('retrieveTransfer')->with('tr_order')->once()->andReturn($this->transfer($group, 200));
        $connect->shouldReceive('reverse')->with('tr_order', 600, 800)->once();
        $this->artisan('settlements:run')->assertSuccessful();
        $this->assertSame('revoked', $order->enrollment()->sole()->status);

        $this->signIn($course->instructor);
        $this->getJson('/api/instructor/settlements')->assertOk()->assertJsonPath('data.0.status', 'reversed')
            ->assertJsonPath('data.0.reversed_minor', 800)->assertJsonMissingPath('data.0.stripe_transfer_id');
        $this->signIn(User::factory()->approvedInstructor()->create());
        $this->getJson('/api/instructor/settlements')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson('/api/admin/settlements')->assertForbidden();
        $this->signIn(User::factory()->create(['role' => 'admin']));
        $this->getJson('/api/admin/settlements')->assertOk()->assertJsonPath('data.0.stripe_transfer_id', 'tr_order');
    }

    public function test_uncertain_transfer_is_found_on_retry_without_creating_another_transfer(): void
    {
        [$order, $course] = $this->checkout();
        $this->pay($order)->assertNoContent();
        $this->account($course);
        $this->travel(25)->hours();
        $group = 'trenedu-settlement-'.$order->checkout_key;
        $stripe = $this->mock(StripeConnect::class);
        $stripe->shouldReceive('payment')->with('pi_order')->times(4)->andReturn($this->payment());
        $stripe->shouldReceive('accountReady')->with('acct_owner')->twice()->andReturnTrue();
        $stripe->shouldReceive('findTransfer')->with($group)->twice()->andReturn(null, $this->transfer($group));
        $stripe->shouldReceive('transfer')->once()->andThrow(ApiConnectionException::factory('Simulated timeout'));
        $this->artisan('settlements:run')->assertFailed();
        $this->assertNotNull(InstructorSettlement::query()->sole()->first_transfer_attempt_at);
        $this->travel(16)->minutes();
        $this->artisan('settlements:run')->assertSuccessful();
        $this->assertSame('tr_order', InstructorSettlement::query()->sole()->stripe_transfer_id);
    }

    public function test_full_refund_during_hold_closes_the_settlement_without_sending_funds(): void
    {
        [$order] = $this->checkout();
        $this->pay($order)->assertNoContent();
        app(StripeCheckout::class)->shouldReceive('refundedPayment')->with('pi_order')->once()
            ->andReturn($this->refundData($order, 1000));
        $this->refund()->assertNoContent();
        $stripe = $this->mock(StripeConnect::class);
        $stripe->shouldReceive('payment')->with('pi_order')->once()->andReturn($this->payment(1000));
        $this->travel(25)->hours();
        $this->artisan('settlements:run')->assertSuccessful();
        $this->assertSame('closed', InstructorSettlement::query()->sole()->status);
    }

    public function test_old_uncertain_transfer_is_flagged_without_recreating_it(): void
    {
        [$order, $course] = $this->checkout();
        $this->pay($order)->assertNoContent();
        $this->account($course);
        $settlement = InstructorSettlement::query()->sole();
        $this->travel(48)->hours();
        $settlement->update(['first_transfer_attempt_at' => now()->subDay(), 'transfer_amount' => 800,
            'source_charge_id' => 'ch_order', 'destination_account_id' => 'acct_owner']);
        $stripe = $this->mock(StripeConnect::class);
        $stripe->shouldReceive('payment')->with('pi_order')->twice()->andReturn($this->payment());
        $stripe->shouldReceive('findTransfer')->with('trenedu-settlement-'.$order->checkout_key)->once()->andReturnNull();
        $this->artisan('settlements:run')->assertSuccessful();
        $this->assertSame('action_required', $settlement->fresh()->status);
        $this->assertSame('verify_transfer_before_releasing', $settlement->fresh()->reason);
    }

    public function test_open_dispute_holds_earnings_and_a_lost_dispute_closes_the_settlement(): void
    {
        [$order] = $this->checkout();
        $this->pay($order)->assertNoContent();
        $this->travel(25)->hours();
        $stripe = $this->mock(StripeConnect::class);
        $stripe->shouldReceive('payment')->with('pi_order')->twice()->andReturn(
            array_replace($this->payment(), ['dispute' => 'open']),
            array_replace($this->payment(), ['dispute' => 'lost']),
        );
        $this->artisan('settlements:run')->assertSuccessful();
        $settlement = InstructorSettlement::query()->sole();
        $this->assertSame('payment_under_review', $settlement->reason);
        $this->assertTrue($settlement->next_attempt_at->isFuture());
        $this->webhook('charge.dispute.closed', ['object' => 'dispute', 'payment_intent' => 'pi_order'])->assertNoContent();
        $this->artisan('settlements:run')->assertSuccessful();
        $this->assertSame('closed', $settlement->fresh()->status);
    }

    private function checkout(): array
    {
        $course = Course::factory()->published()->paid('10.00')->create();
        $stripe = $this->mock(StripeCheckout::class);
        $stripe->shouldReceive('create')->once()->withArgs(fn (array $data, string $key) =>
            $data['payment_intent_data']['transfer_group'] === 'trenedu-settlement-'.$key
            && $data['allowed_payment_method_types'] === ['card'])
            ->andReturn(Session::constructFrom(['id' => 'cs_order', 'status' => 'open', 'url' => 'https://checkout.stripe.com/example']));
        $this->signIn(User::factory()->create());
        $this->postJson('/api/student/courses/'.$course->id.'/checkout')->assertCreated();

        return [Order::query()->sole(), $course];
    }

    private function pay(Order $order): TestResponse
    {
        return $this->webhook('checkout.session.completed', [
            'object' => 'checkout.session', 'id' => 'cs_order', 'payment_intent' => 'pi_order',
            'client_reference_id' => (string) $order->id, 'mode' => 'payment', 'payment_status' => 'paid',
            'status' => 'complete', 'currency' => 'usd', 'amount_total' => 1000,
            'metadata' => ['trenedu_checkout' => $order->checkout_key],
        ]);
    }

    private function refund(): TestResponse
    {
        return $this->webhook('refund.updated', ['object' => 'refund', 'status' => 'succeeded', 'payment_intent' => 'pi_order']);
    }

    private function refundData(Order $order, int $amount): array
    {
        return ['checkout_key' => $order->checkout_key, 'amount_received' => 1000, 'currency' => 'usd', 'amount_refunded' => $amount];
    }

    private function webhook(string $type, array $object): TestResponse
    {
        $body = json_encode(['id' => 'evt_fixture', 'object' => 'event', 'type' => $type, 'data' => ['object' => $object]], JSON_THROW_ON_ERROR);
        $time = time();
        $signature = hash_hmac('sha256', "$time.$body", 'whsec_fixture');

        return $this->call('POST', '/api/stripe/webhook', [], [], [], [
            'CONTENT_TYPE' => 'application/json', 'HTTP_STRIPE_SIGNATURE' => "t=$time,v1=$signature",
        ], $body);
    }

    private function account(Course $course): void
    {
        InstructorStripeAccount::query()->create(['instructor_id' => $course->instructor_id, 'country' => 'US',
            'provisioning_key' => fake()->uuid(), 'stripe_account_id' => 'acct_owner']);
    }

    private function payment(int $refunded = 0): array
    {
        return ['charge' => 'ch_order', 'group' => 'trenedu-settlement-'.Order::query()->sole()->checkout_key,
            'currency' => 'usd', 'amount' => 1000, 'refunded' => $refunded, 'dispute' => null];
    }

    private function transfer(string $group, int $reversed = 0): Transfer
    {
        return Transfer::constructFrom(['id' => 'tr_order', 'transfer_group' => $group, 'source_transaction' => 'ch_order',
            'destination' => 'acct_owner', 'amount' => 800, 'amount_reversed' => $reversed, 'currency' => 'usd']);
    }

    private function signIn(User $user): void
    {
        $this->app['auth']->forgetGuards();
        $this->actingAs($user, 'web');
    }
}
