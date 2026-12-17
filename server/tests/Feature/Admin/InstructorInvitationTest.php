<?php

namespace Tests\Feature\Admin;

use App\Models\User;
use App\Notifications\Auth\InstructorPasswordSetup;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class InstructorInvitationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Notification::fake();
        config(['app.frontend_url' => 'http://localhost:5173']);
    }

    public function test_admin_can_create_an_approved_instructor_and_send_password_setup_email(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'email_verified_at' => null]);
        $response = $this->actingAs($admin, 'web')->postJson('/api/admin/instructors', [
            'name' => 'New Instructor', 'email' => 'INSTRUCTOR@example.com',
            'headline' => 'Laravel teacher', 'locale' => 'ar',
        ])->assertCreated()->assertJsonPath('data.role', 'instructor')
            ->assertJsonPath('data.requires_email_verification', false)
            ->assertJsonPath('data.profile.approval_status', 'approved')
            ->assertJsonPath('data.profile.approved_by', $admin->id)
            ->assertJsonMissingPath('data.password')->assertJsonMissingPath('data.token');

        $instructor = User::findOrFail($response->json('data.id'));
        $this->assertSame('instructor@example.com', $instructor->email);
        $this->assertNull($instructor->email_verified_at);
        $this->assertNotNull($instructor->instructorProfile->approved_at);
        $this->assertAuthenticatedAs($admin, 'web');
        Notification::assertNotSentTo($instructor, VerifyEmail::class);
        Notification::assertSentTo($instructor, InstructorPasswordSetup::class, function ($notification) use ($instructor) {
            $this->assertTrue($notification->afterCommit);
            $this->assertSame('Set up your instructor account', $notification->toMail($instructor)->subject);
            $this->assertStringStartsWith('http://localhost:5173/reset-password?', $notification->toMail($instructor)->actionUrl);
            return true;
        });
        $this->assertDatabaseHas('password_reset_tokens', ['email' => $instructor->email]);
    }

    public function test_invited_instructor_can_set_password_and_log_in_without_separate_verification(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $response = $this->actingAs($admin, 'web')->postJson('/api/admin/instructors', [
            'name' => 'Instructor', 'email' => 'instructor@example.com',
        ])->assertCreated();
        $instructor = User::findOrFail($response->json('data.id'));
        $notification = Notification::sent($instructor, InstructorPasswordSetup::class)->sole();
        $token = $notification->token;
        $this->postJson('/logout')->assertNoContent();
        $this->app['auth']->forgetGuards();

        $body = ['email' => $instructor->email, 'token' => $token,
            'password' => 'InstructorPassword123', 'password_confirmation' => 'InstructorPassword123'];
        $this->postJson('/reset-password', $body)->assertOk();
        $this->assertNotNull($instructor->fresh()->email_verified_at);
        $this->assertTrue(Hash::check('InstructorPassword123', $instructor->fresh()->password));
        $this->assertGuest('web');
        $this->postJson('/reset-password', $body)->assertUnprocessable();
        $this->postJson('/login', ['email' => $instructor->email, 'password' => 'InstructorPassword123'])->assertOk();
        $this->getJson('/api/user')->assertOk()->assertJsonPath('data.role', 'instructor');
        Notification::assertNotSentTo($instructor, VerifyEmail::class);
    }

    public function test_students_instructors_and_suspended_admins_cannot_create_instructors(): void
    {
        foreach ([['student', 'active'], ['instructor', 'active'], ['admin', 'suspended']] as [$role, $status]) {
            $this->app['auth']->forgetGuards();
            $user = User::factory()->create(['role' => $role, 'status' => $status]);
            $this->actingAs($user, 'web')->postJson('/api/admin/instructors', [
                'name' => 'Forbidden', 'email' => 'forbidden@example.com',
            ])->assertForbidden();
        }
        $this->assertDatabaseMissing('users', ['email' => 'forbidden@example.com']);
        Notification::assertNothingSent();
    }

    public function test_admin_cannot_supply_a_password_or_override_instructor_workflow_fields(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $this->actingAs($admin, 'web')->postJson('/api/admin/instructors', [
            'name' => 'Instructor', 'email' => 'instructor@example.com', 'password' => 'Password123',
            'role' => 'admin', 'approval_status' => 'rejected', 'approved_by' => $admin->id,
        ])->assertUnprocessable()->assertJsonValidationErrors(['password', 'role', 'approval_status', 'approved_by']);
        $this->assertDatabaseCount('instructor_profiles', 0);
    }

    public function test_an_invited_instructor_can_request_a_fresh_setup_link_if_the_original_expires(): void
    {
        $instructor = User::factory()->unverified()->create(['role' => 'instructor']);
        $this->postJson('/forgot-password', ['email' => $instructor->email])->assertOk();
        Notification::assertSentTo($instructor, InstructorPasswordSetup::class);
        Notification::assertNotSentTo($instructor, VerifyEmail::class);
    }

    public function test_stateful_admin_api_posts_require_csrf_outside_the_test_bypass(): void
    {
        $this->app['env'] = 'local';
        $admin = User::factory()->create(['role' => 'admin']);
        $body = ['name' => 'Instructor', 'email' => 'instructor@example.com'];
        $this->actingAs($admin, 'web')->withHeader('Origin', 'http://localhost:5173')
            ->withSession(['_token' => 'known-csrf'])->postJson('/api/admin/instructors', $body)->assertStatus(419);
        $this->withSession(['_token' => 'known-csrf'])->withHeader('X-CSRF-TOKEN', 'known-csrf')
            ->postJson('/api/admin/instructors', $body)->assertCreated();
    }

    public function test_first_admin_is_created_through_the_console_without_a_verification_email(): void
    {
        $this->artisan('app:create-admin', ['email' => 'admin@example.com', '--name' => 'Administrator'])
            ->expectsQuestion('Password (at least 12 characters, letters and numbers)', 'AdminPassword123')
            ->expectsQuestion('Confirm password', 'AdminPassword123')
            ->assertSuccessful();
        $admin = User::where('email', 'admin@example.com')->sole();
        $this->assertSame('admin', $admin->role);
        $this->assertTrue(Hash::check('AdminPassword123', $admin->password));
        Notification::assertNothingSent();
    }
}
