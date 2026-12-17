<?php

namespace Tests\Feature\Admin;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class UserManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_only_active_admins_can_list_read_and_change_accounts(): void
    {
        $student = User::factory()->create();
        $other = User::factory()->create();
        $url = "/api/admin/users/{$student->id}";
        $this->getJson('/api/admin/users')->assertUnauthorized();
        $this->getJson($url)->assertUnauthorized();
        $this->patchJson("$url/status", ['status' => 'suspended'])->assertUnauthorized();

        foreach ([$other, User::factory()->create(['role' => 'instructor']),
            User::factory()->create(['role' => 'admin', 'status' => 'suspended'])] as $caller) {
            $this->signInAs($caller)->getJson('/api/admin/users')->assertForbidden();
            $this->getJson($url)->assertForbidden();
            $this->patchJson("$url/status", ['status' => 'suspended'])->assertForbidden();
        }

        $this->assertSame('active', $student->fresh()->status);
    }

    public function test_admin_can_filter_and_paginate_users_without_exposing_credentials(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $match = User::factory()->create(['name' => 'Rana_Test', 'status' => 'suspended']);
        User::factory()->create(['name' => 'RanaXTest', 'status' => 'suspended']);
        User::factory()->create(['name' => 'Rana_Test active']);
        User::factory()->create(['name' => 'Rana_Test instructor', 'role' => 'instructor', 'status' => 'suspended']);
        $deleted = User::factory()->create(['name' => 'Rana_Test deleted', 'status' => 'suspended']);
        $deleted->delete();

        $this->signInAs($admin)->getJson('/api/admin/users?search=rana_test&role=student&status=suspended&per_page=1')
            ->assertOk()->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.id', $match->id)
            ->assertJsonMissingPath('data.0.password')->assertJsonMissingPath('data.0.remember_token');
        $this->getJson('/api/admin/users?search='.urlencode($match->email))->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/admin/users?role=guest&status=locked&page=0&per_page=101')
            ->assertUnprocessable()->assertJsonValidationErrors(['role', 'status', 'page', 'per_page']);
        $this->getJson("/api/admin/users/{$deleted->id}")->assertNotFound();
        $this->patchJson("/api/admin/users/{$deleted->id}/status", ['status' => 'active'])->assertNotFound();

        $instructor = User::factory()->create(['role' => 'instructor']);
        $profile = $instructor->instructorProfile()->create(['headline' => 'Laravel instructor', 'approval_status' => 'approved']);
        $this->getJson("/api/admin/users/{$instructor->id}")->assertOk()
            ->assertJsonPath('data.instructor_profile.id', $profile->id)
            ->assertJsonPath('data.instructor_profile.approval_status', 'approved')
            ->assertJsonMissingPath('data.password');
    }

    public function test_suspension_revokes_tokens_and_database_sessions_and_reactivation_allows_login(): void
    {
        config(['session.driver' => 'database']);
        $admin = User::factory()->create(['role' => 'admin']);
        $student = User::factory()->create(['password' => 'valid-test-password', 'remember_token' => 'saved-remember-token']);
        $token = $student->createToken('test-device')->plainTextToken;
        $adminToken = $admin->createToken('admin-device')->accessToken;
        DB::table(config('session.table'))->insert([
            ['id' => 'old-student-session', 'user_id' => $student->id, 'payload' => '', 'last_activity' => time()],
            ['id' => 'other-admin-session', 'user_id' => $admin->id, 'payload' => '', 'last_activity' => time()],
        ]);

        $url = "/api/admin/users/{$student->id}/status";
        $this->signInAs($admin)->patchJson($url, ['status' => 'suspended'])->assertOk()
            ->assertJsonPath('data.status', 'suspended');
        $this->assertDatabaseMissing('sessions', ['id' => 'old-student-session']);
        $this->assertDatabaseHas('sessions', ['id' => 'other-admin-session']);
        $this->assertDatabaseHas('personal_access_tokens', ['id' => $adminToken->id]);
        $this->assertSame(0, $student->tokens()->count());
        $this->assertNull($student->fresh()->remember_token);

        $this->app['auth']->forgetGuards();
        $this->app['auth']->shouldUse('web');
        $credentials = ['email' => $student->email, 'password' => 'valid-test-password'];
        $this->postJson('/login', $credentials)->assertUnprocessable()->assertJsonValidationErrors('email');
        $legacyToken = $student->createToken('legacy-token')->accessToken;
        $this->signInAs($admin)->patchJson($url, ['status' => 'active'])->assertOk()->assertJsonPath('data.status', 'active');
        $this->assertDatabaseMissing('personal_access_tokens', ['id' => $legacyToken->id]);

        $this->app['auth']->forgetGuards();
        $this->getJson('/api/user', ['Authorization' => 'Bearer '.$token])->assertUnauthorized();
        $this->app['auth']->forgetGuards();
        $this->app['auth']->shouldUse('web');
        $this->postJson('/login', $credentials)->assertOk()->assertJsonPath('data.id', $student->id);
    }

    public function test_admin_cannot_suspend_self_or_change_protected_fields(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $otherAdmin = User::factory()->create(['role' => 'admin']);
        $url = "/api/admin/users/{$otherAdmin->id}/status";
        $this->signInAs($admin)->patchJson("/api/admin/users/{$admin->id}/status", ['status' => 'suspended'])
            ->assertConflict();
        $this->patchJson($url, ['status' => 'disabled', 'role' => 'student', 'email' => null])
            ->assertUnprocessable()->assertJsonValidationErrors(['status', 'role', 'email']);
        $this->assertSame('active', $otherAdmin->fresh()->status);
        $this->patchJson($url, ['status' => 'suspended'])->assertOk()
            ->assertJsonPath('data.status', 'suspended')->assertJsonPath('data.role', 'admin');
        $stamp = $otherAdmin->fresh()->updated_at;
        $this->travel(1)->hours();
        $this->patchJson($url, ['status' => 'suspended'])->assertOk();
        $this->assertTrue($stamp->equalTo($otherAdmin->fresh()->updated_at));
        $this->assertSame('active', $admin->fresh()->status);
    }

    private function signInAs(User $user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->actingAs($user, 'web');
    }
}
