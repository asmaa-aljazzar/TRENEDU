<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use App\Notifications\Auth\InstructorPasswordSetup;
use Illuminate\Auth\Events\Verified;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Testing\Fakes\NotificationFake;
use Symfony\Component\Mailer\Exception\TransportException;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Notification::fake();
        config(['app.frontend_url' => 'http://localhost:5173']);
    }

    public function test_registration_creates_only_a_student_and_sends_verification_email(): void
    {
        $response = $this->postJson('/register', [
            'name' => 'New Student', 'email' => 'STUDENT@example.com',
            'password' => 'Password123', 'password_confirmation' => 'Password123', 'locale' => 'ar',
        ])->assertCreated()->assertJsonPath('data.role', 'student')
            ->assertJsonPath('data.requires_email_verification', true)
            ->assertJsonMissingPath('data.password');

        $student = User::findOrFail($response->json('data.id'));
        $this->assertAuthenticatedAs($student);
        $this->assertSame('student@example.com', $student->email);
        $this->assertTrue(Hash::check('Password123', $student->password));
        $this->assertNull($student->email_verified_at);
        Notification::assertSentTo($student, VerifyEmail::class);
        Notification::assertNotSentTo($student, InstructorPasswordSetup::class);
        $this->getJson('/api/user')->assertForbidden();
    }

    // A mail outage must not turn a saved registration into a failed form submission.
    public function test_registration_survives_a_mail_transport_failure(): void
    {
        $this->simulateMailOutage();

        $response = $this->postJson('/register', [
            'name' => 'New Student', 'email' => 'new@example.com',
            'password' => 'Password123', 'password_confirmation' => 'Password123',
        ])->assertCreated()->assertJsonPath('verification_email_sent', false);

        $student = User::findOrFail($response->json('data.id'));
        $this->assertAuthenticatedAs($student);
        $this->assertNull($student->email_verified_at);
        $this->getJson('/api/user')->assertForbidden();
    }

    public function test_registration_rejects_privilege_escalation_and_weak_passwords(): void
    {
        $this->postJson('/register', [
            'name' => 'Attacker', 'email' => 'attacker@example.com', 'password' => 'short',
            'password_confirmation' => 'short', 'role' => 'admin', 'status' => 'active',
            'email_verified_at' => now()->toISOString(),
        ])->assertUnprocessable()->assertJsonValidationErrors(['role', 'status', 'email_verified_at', 'password']);

        $this->assertDatabaseCount('users', 0);
    }

    public function test_duplicate_registration_is_rejected(): void
    {
        User::factory()->create(['email' => 'student@example.com']);
        $this->postJson('/register', [
            'name' => 'Student', 'email' => 'student@example.com',
            'password' => 'Password123', 'password_confirmation' => 'Password123',
        ])->assertUnprocessable()->assertJsonValidationErrors('email');
    }

    public function test_active_users_can_log_in_and_log_out(): void
    {
        $student = User::factory()->create();
        $this->postJson('/login', ['email' => $student->email, 'password' => 'password', 'remember' => true])
            ->assertOk()->assertJsonPath('data.id', $student->id);
        $this->assertAuthenticatedAs($student);
        $this->getJson('/api/user')->assertOk()->assertJsonPath('data.email', $student->email);
        $this->postJson('/logout')->assertNoContent();
        $this->assertGuest();
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/user')->assertUnauthorized();
    }

    public function test_bad_password_suspended_and_deleted_users_cannot_log_in(): void
    {
        $student = User::factory()->create();
        $this->postJson('/login', ['email' => $student->email, 'password' => 'wrong'])->assertUnprocessable();
        $student->status = 'suspended';
        $student->save();
        $this->postJson('/login', ['email' => $student->email, 'password' => 'password'])->assertUnprocessable();
        $student->status = 'active';
        $student->save();
        $student->delete();
        $this->postJson('/login', ['email' => $student->email, 'password' => 'password'])->assertUnprocessable();
        $this->assertGuest();
    }

    public function test_login_is_rate_limited_after_five_failed_attempts(): void
    {
        $student = User::factory()->create();
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->postJson('/login', ['email' => $student->email, 'password' => 'wrong'])->assertUnprocessable();
        }
        $this->postJson('/login', ['email' => $student->email, 'password' => 'password'])
            ->assertUnprocessable()->assertJsonValidationErrors('email');
        $this->assertGuest();
    }

    public function test_unverified_student_can_log_in_and_resend_verification_but_cannot_access_api(): void
    {
        $student = User::factory()->unverified()->create();
        $this->postJson('/login', ['email' => $student->email, 'password' => 'password'])->assertOk();
        $this->getJson('/api/user')->assertForbidden();
        $this->postJson('/email/verification-notification')->assertOk()->assertJsonPath('message', 'Verification link sent.');
        Notification::assertSentTo($student, VerifyEmail::class);
    }

    // Resend must report a safe retryable error without exposing the SMTP exception.
    public function test_verification_resend_reports_mail_outage_without_exposing_transport_details(): void
    {
        $student = User::factory()->unverified()->create();
        $this->simulateMailOutage();

        $this->actingAs($student, 'web')->postJson('/email/verification-notification')
            ->assertStatus(503)->assertJsonPath('code', 'mail_unavailable')
            ->assertDontSee('Simulated mail outage');
        $this->assertNull($student->fresh()->email_verified_at);
    }

    public function test_signed_verification_link_verifies_the_logged_in_student(): void
    {
        Event::fake([Verified::class]);
        $student = User::factory()->unverified()->create();
        $url = $this->verificationUrl($student);
        $this->actingAs($student, 'web')->getJson($url)->assertOk();
        $this->assertNotNull($student->fresh()->email_verified_at);
        Event::assertDispatched(Verified::class);
        $this->getJson('/api/user')->assertOk();
        $this->getJson($url)->assertOk();
        Event::assertDispatchedTimes(Verified::class, 1);
    }

    public function test_browser_verification_redirects_to_the_react_confirmation_page(): void
    {
        $student = User::factory()->unverified()->create();
        $this->actingAs($student)->get($this->verificationUrl($student))
            ->assertRedirect('http://localhost:5173/email-verified?verified=1');
    }

    public function test_verification_rejects_wrong_user_invalid_hash_expired_or_tampered_links(): void
    {
        $student = User::factory()->unverified()->create();
        $otherStudent = User::factory()->unverified()->create();
        $this->actingAs($otherStudent)->getJson($this->verificationUrl($student))->assertForbidden();
        $this->actingAs($student)->getJson($this->verificationUrl($student, 'bad-hash'))->assertForbidden();
        $this->getJson($this->verificationUrl($student).'&tampered=1')->assertForbidden();
        $expired = URL::temporarySignedRoute('verification.verify', now()->subMinute(), [
            'id' => $student->id, 'hash' => sha1($student->email),
        ]);
        $this->getJson($expired)->assertForbidden();
        $this->assertNull($student->fresh()->email_verified_at);
    }

    public function test_verified_students_and_nonstudents_do_not_receive_verification_emails(): void
    {
        foreach (['student', 'instructor', 'admin'] as $role) {
            $this->app['auth']->forgetGuards();
            $user = User::factory()->create(['role' => $role, 'email_verified_at' => $role === 'student' ? now() : null]);
            $this->actingAs($user, 'web')->postJson('/email/verification-notification')->assertOk();
            $this->getJson('/api/user')->assertOk();
            if ($role !== 'student') {
                $user->sendEmailVerificationNotification();
                $this->getJson($this->verificationUrl($user))->assertForbidden();
            }
        }
        Notification::assertNothingSent();
    }

    public function test_guests_cannot_access_protected_routes(): void
    {
        $this->getJson('/api/user')->assertUnauthorized();
        $this->postJson('/api/admin/instructors', [])->assertUnauthorized();
        $this->postJson('/email/verification-notification')->assertUnauthorized();
        $this->postJson('/logout')->assertUnauthorized();
    }

    public function test_existing_sessions_of_suspended_users_are_blocked_but_can_log_out(): void
    {
        $student = User::factory()->create(['status' => 'suspended']);
        $this->actingAs($student)->getJson('/api/user')->assertForbidden();
        $this->postJson('/email/verification-notification')->assertForbidden();
        $this->postJson('/logout')->assertNoContent();
    }

    public function test_reset_emails_do_not_disclose_unknown_or_inactive_accounts(): void
    {
        $student = User::factory()->create();
        $suspended = User::factory()->create(['status' => 'suspended']);
        $deleted = User::factory()->create();
        $deleted->delete();

        $known = $this->postJson('/forgot-password', ['email' => $student->email])->assertOk()->json();
        foreach (['missing@example.com', $suspended->email, $deleted->email] as $email) {
            $this->assertSame($known, $this->postJson('/forgot-password', ['email' => $email])->assertOk()->json());
        }
        Notification::assertSentTo($student, ResetPassword::class, function (ResetPassword $notification) use ($student) {
            $url = $notification->toMail($student)->actionUrl;
            $this->assertStringStartsWith('http://localhost:5173/reset-password?', $url);
            $this->assertStringContainsString('email='.urlencode($student->email), $url);
            return true;
        });
        Notification::assertNotSentTo($suspended, ResetPassword::class);
        Notification::assertNotSentTo($deleted, ResetPassword::class);
    }

    // Password recovery must give the same answer for existing and unknown accounts during an outage.
    public function test_password_reset_mail_outage_keeps_account_existence_private(): void
    {
        $student = User::factory()->create();
        $this->simulateMailOutage();

        $known = $this->postJson('/forgot-password', ['email' => $student->email])->assertOk()->json();
        $unknown = $this->postJson('/forgot-password', ['email' => 'missing@example.com'])->assertOk()->json();
        $this->assertSame($known, $unknown);
    }

    // Replace notification delivery with a deterministic transport failure for auth tests.
    private function simulateMailOutage(): void
    {
        Notification::swap(new class extends NotificationFake
        {
            public function send($notifiables, $notification)
            {
                throw new TransportException('Simulated mail outage');
            }
        });
    }

    public function test_student_can_reset_password_once_without_bypassing_email_verification(): void
    {
        $student = User::factory()->unverified()->create();
        $token = Password::createToken($student);
        $body = ['email' => $student->email, 'token' => $token, 'password' => 'NewPassword123', 'password_confirmation' => 'NewPassword123'];
        $this->postJson('/reset-password', $body)->assertOk();
        $this->assertTrue(Hash::check('NewPassword123', $student->fresh()->password));
        $this->assertNull($student->fresh()->email_verified_at);
        $this->assertGuest();
        $this->postJson('/reset-password', $body)->assertUnprocessable();
        $this->postJson('/login', ['email' => $student->email, 'password' => 'password'])->assertUnprocessable();
        $this->postJson('/login', ['email' => $student->email, 'password' => 'NewPassword123'])->assertOk();
    }

    public function test_reset_rejects_invalid_expired_tokens_mismatch_and_suspended_accounts(): void
    {
        $student = User::factory()->create();
        $token = Password::createToken($student);
        $body = ['email' => $student->email, 'token' => $token, 'password' => 'NewPassword123', 'password_confirmation' => 'NewPassword123'];
        $this->postJson('/reset-password', [...$body, 'token' => 'invalid'])->assertUnprocessable();
        $this->postJson('/reset-password', [...$body, 'password_confirmation' => 'different'])->assertUnprocessable();
        $this->travel(61)->minutes();
        $this->postJson('/reset-password', $body)->assertUnprocessable();
        $this->travelBack();
        $student->status = 'suspended';
        $student->save();
        $this->postJson('/reset-password', $body)->assertUnprocessable();
    }

    public function test_an_old_password_session_is_invalid_after_reset(): void
    {
        $student = User::factory()->create();
        $oldHash = $student->password;
        $token = Password::createToken($student);
        $this->postJson('/reset-password', ['email' => $student->email, 'token' => $token,
            'password' => 'NewPassword123', 'password_confirmation' => 'NewPassword123'])->assertOk();
        $this->actingAs($student->fresh())->withSession(['password_hash_web' => $oldHash])
            ->withHeader('Origin', 'http://localhost:5173')->getJson('/api/user')->assertUnauthorized();
    }

    public function test_csrf_cookie_and_credentialed_cors_are_available_for_react(): void
    {
        $this->withHeader('Origin', 'http://localhost:5173')->get('/sanctum/csrf-cookie')
            ->assertNoContent()->assertCookie('XSRF-TOKEN')
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:5173')
            ->assertHeader('Access-Control-Allow-Credentials', 'true');
        $this->withHeader('Origin', 'https://untrusted.example')->get('/sanctum/csrf-cookie')
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:5173');
    }

    public function test_web_authentication_posts_require_csrf_outside_the_test_bypass(): void
    {
        $this->app['env'] = 'local';
        $student = User::factory()->create();
        $body = ['email' => $student->email, 'password' => 'password'];
        $this->withSession(['_token' => 'known-csrf'])->postJson('/login', $body)->assertStatus(419);
        $this->withSession(['_token' => 'known-csrf'])->withHeader('X-CSRF-TOKEN', 'known-csrf')
            ->postJson('/login', $body)->assertOk();
    }

    private function verificationUrl(User $user, ?string $hash = null): string
    {
        return URL::temporarySignedRoute('verification.verify', now()->addHour(), [
            'id' => $user->id, 'hash' => $hash ?? sha1($user->email),
        ]);
    }
}
