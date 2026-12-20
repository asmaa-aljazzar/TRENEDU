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
                && $params['success_url'] === 'http://localhost:5173/checkout/success?order_id='.Order::query()->sole()->id;
        })->andThrow(ApiConnectionException::factory('Simulated timeout'));
        $this->postJson($url)->assertServiceUnavailable();
        $order = Order::query()->sole();
        $course->update(['title' => 'Updated']);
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

    public function test_price_change_expires_the_old_session_before_creating_a_new_order(): void
    {
        [$course] = $this->scenario();
        $buyer = User::factory()->create(['role' => 'instructor']);
        $order = $this->pending($course, $buyer);
        $order->update(['stripe_session_id' => null]);
        $order->checkout_parameters = ['line_items' => [['price_data' => ['unit_amount' => 2499]]]];
        $order->save();
        $course->update(['price' => '31.00']);

        $stripe = $this->mock(StripeCheckout::class);
        $stripe->shouldReceive('create')->once()->ordered()->with($order->checkout_parameters, $order->checkout_key)
            ->andReturn(Session::constructFrom(['id' => 'cs_old', 'status' => 'open']));
        $stripe->shouldReceive('expire')->once()->ordered()->with('cs_old', $order->checkout_key)
            ->andReturn(Session::constructFrom(['id' => 'cs_old', 'status' => 'expired']));
        $stripe->shouldReceive('create')->once()->ordered()->withArgs(fn (array $params, string $key) =>
            $params['line_items'][0]['price_data']['unit_amount'] === 3100 && $key !== $order->checkout_key
        )->andReturn(Session::constructFrom([
            'id' => 'cs_new', 'status' => 'open', 'url' => 'https://checkout.stripe.com/new',
        ]));

        $response = $this->signInAs($buyer)->postJson("/api/student/courses/{$course->id}/checkout")
            ->assertCreated()->assertJsonPath('data.amount', '31.00')->assertJsonPath('checkout_url', 'https://checkout.stripe.com/new');
        $this->assertDatabaseHas('orders', ['id' => $order->id, 'status' => 'cancelled', 'stripe_session_id' => 'cs_old']);
        $this->assertDatabaseCount('orders', 2);
        $this->getJson('/api/student/orders')->assertOk()->assertJsonCount(2, 'data');
        $this->getJson('/api/student/orders/'.$response->json('data.id'))->assertOk();
    }

    public function test_price_change_does_not_replace_a_checkout_that_completed_during_expiration(): void
    {
        [$course, $student] = $this->scenario();
        $order = $this->pending($course, $student);
        $course->update(['price' => '31.00']);

        $stripe = $this->mock(StripeCheckout::class);
        $stripe->shouldReceive('retrieve')->once()->with($order->stripe_session_id)
            ->andReturn(Session::constructFrom(['id' => $order->stripe_session_id, 'status' => 'open']));
        $stripe->shouldReceive('expire')->once()->with($order->stripe_session_id, $order->checkout_key)
            ->andReturn(Session::constructFrom(['id' => $order->stripe_session_id, 'status' => 'complete']));
        $stripe->shouldNotReceive('create');

        $this->signInAs($student)->postJson("/api/student/courses/{$course->id}/checkout")->assertConflict();
        $this->assertDatabaseHas('orders', ['id' => $order->id, 'status' => 'pending']);
        $this->assertDatabaseCount('orders', 1);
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

    public function test_paying_through_checkout_unlocks_content_and_a_full_refund_blocks_it_again(): void
    {
        [$course, $student] = $this->scenario();
        $lesson = $course->lessons()->create(['title' => 'First lesson', 'position' => 1, 'content' => 'Paid content']);
        $base = "/api/student/courses/{$course->id}";
        $lessonUrl = "$base/lessons/{$lesson->id}";
        $stripe = $this->mock(StripeCheckout::class);
        $stripe->shouldReceive('create')->once()->andReturn(Session::constructFrom([
            'id' => 'cs_paid_fixture', 'status' => 'open', 'url' => 'https://checkout.stripe.com/example',
        ]));
        $this->signInAs($student)->postJson("$base/checkout")->assertCreated()->assertJsonPath('data.status', 'pending');
        $this->getJson($lessonUrl)->assertForbidden();

        $order = Order::query()->sole();
        $this->webhook('checkout.session.completed', $this->checkoutSession($order))->assertNoContent();
        $enrollment = $order->enrollment()->sole();
        $this->getJson("/api/student/orders/{$order->id}")->assertOk()->assertJsonPath('data.enrollment_id', $enrollment->id);
        $this->getJson($lessonUrl)->assertOk()->assertJsonPath('data.content', 'Paid content');
        $this->putJson("$lessonUrl/progress", ['is_completed' => true])->assertCreated();

        $stripe->shouldReceive('refundedPayment')->once()->with('pi_paid_fixture')->andReturn([
            'checkout_key' => $order->checkout_key,
            'amount_received' => 2499,
            'amount_refunded' => 2499,
            'currency' => 'usd',
        ]);
        $this->webhook('refund.updated', ['object' => 'refund', 'status' => 'succeeded', 'payment_intent' => 'pi_paid_fixture'])
            ->assertNoContent();
        $this->getJson($lessonUrl)->assertForbidden();
        $this->getJson("/api/student/enrollments/{$enrollment->id}")->assertOk()->assertJsonPath('data.status', 'revoked');
        $this->assertDatabaseHas('lesson_progress', ['enrollment_id' => $enrollment->id, 'lesson_id' => $lesson->id]);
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
