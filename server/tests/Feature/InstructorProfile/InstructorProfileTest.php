<?php

namespace Tests\Feature\InstructorProfile;

use App\Models\User;
use App\Notifications\Auth\InstructorPasswordSetup;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class InstructorProfileTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_invite_a_pending_instructor_and_password_setup_still_works(): void
    {
        Notification::fake();
        $admin = User::factory()->create(['role' => 'admin']);
        $this->signInAs($admin)->postJson('/api/admin/instructors', [
            'name' => 'Instructor',
            'email' => 'pending@example.com',
            'headline' => 'Backend developer',
            'requires_approval' => true,
        ])->assertCreated()
            ->assertJsonPath('data.profile.approval_status', 'pending')
            ->assertJsonPath('data.profile.approved_by', null)
            ->assertJsonPath('data.profile.approved_at', null);

        $instructor = User::query()->where('email', 'pending@example.com')->sole();
        Notification::assertSentTo($instructor, InstructorPasswordSetup::class);
        $this->signInAs($instructor)->getJson('/api/instructor/profile')->assertOk()
            ->assertJsonPath('data.approval_status', 'pending');
        $this->getJson('/api/instructor/courses')->assertForbidden();
    }

    public function test_instructors_can_edit_only_their_own_profile_content(): void
    {
        $owner = $this->instructor(['headline' => 'Before', 'portfolio_url' => 'https://example.com/old']);
        $other = $this->instructor(['headline' => 'Other']);
        $url = '/api/instructor/profile';
        $this->getJson($url)->assertUnauthorized();
        $this->signInAs(User::factory()->create())->getJson($url)->assertForbidden();
        $this->signInAs(User::factory()->create(['role' => 'admin']))->getJson($url)->assertForbidden();

        $this->signInAs($owner)->patchJson($url, [
            'user_id' => $other->id,
            'approval_status' => 'approved',
            'approved_by' => null,
            'portfolio_url' => 'ftp://example.com/profile',
        ])->assertUnprocessable()->assertJsonValidationErrors(['user_id', 'approval_status', 'approved_by', 'portfolio_url']);

        $this->patchJson($url, ['headline' => 'After', 'portfolio_url' => null])->assertOk()
            ->assertJsonPath('data.headline', 'After')->assertJsonPath('data.portfolio_url', null)
            ->assertJsonPath('data.approval_status', 'pending')
            ->assertJsonMissingPath('data.approved_by')->assertJsonMissingPath('data.instructor');
        $this->assertSame('Other', $other->instructorProfile()->sole()->headline);
    }

    public function test_approval_rejection_and_resubmission_control_teaching_access(): void
    {
        $owner = $this->instructor();
        $profile = $owner->instructorProfile()->sole();
        $admin = User::factory()->create(['role' => 'admin']);
        $secondAdmin = User::factory()->create(['role' => 'admin']);
        $url = "/api/admin/instructor-profiles/{$profile->id}/approval";

        $this->signInAs($owner)->patchJson($url, ['approval_status' => 'approved'])->assertForbidden();
        $this->signInAs($admin)->patchJson($url, ['approval_status' => 'rejected'])
            ->assertUnprocessable()->assertJsonValidationErrors('rejection_reason');
        $response = $this->patchJson($url, ['approval_status' => 'approved'])->assertOk()
            ->assertJsonPath('data.approval_status', 'approved')->assertJsonPath('data.approved_by', $admin->id);
        $this->assertNotNull($response->json('data.approved_at'));
        $this->travel(1)->hours();
        $this->signInAs($secondAdmin)->patchJson($url, ['approval_status' => 'approved'])
            ->assertOk()->assertJsonPath('data.approved_by', $admin->id)
            ->assertJsonPath('data.approved_at', $response->json('data.approved_at'));

        $this->signInAs($owner)->getJson('/api/instructor/courses')->assertOk();
        $this->patchJson('/api/instructor/profile', ['headline' => 'Updated after approval'])
            ->assertOk()->assertJsonPath('data.approval_status', 'approved');
        $this->postJson('/api/instructor/profile/submit')->assertConflict();

        $reason = 'Add a portfolio with a working link.';
        $this->signInAs($admin)->patchJson($url, ['approval_status' => 'rejected', 'rejection_reason' => $reason])
            ->assertOk()->assertJsonPath('data.rejection_reason', $reason)
            ->assertJsonPath('data.approved_by', null)->assertJsonPath('data.approved_at', null);

        $this->signInAs($owner)->getJson('/api/instructor/courses')->assertForbidden();
        $this->getJson('/api/instructor/profile')->assertOk()->assertJsonPath('data.rejection_reason', $reason);
        $this->patchJson('/api/instructor/profile', ['portfolio_url' => 'https://example.com/portfolio'])->assertOk()
            ->assertJsonPath('data.approval_status', 'rejected');
        $this->postJson('/api/instructor/profile/submit')->assertOk()
            ->assertJsonPath('data.approval_status', 'pending')->assertJsonPath('data.rejection_reason', null);
        $this->postJson('/api/instructor/profile/submit')->assertOk()->assertJsonPath('data.approval_status', 'pending');

        $this->signInAs($secondAdmin)->patchJson($url, ['approval_status' => 'approved'])->assertOk()
            ->assertJsonPath('data.approved_by', $secondAdmin->id);
        $this->patchJson($url, ['approval_status' => 'pending'])->assertOk()
            ->assertJsonPath('data.approval_status', 'pending')->assertJsonPath('data.approved_at', null);
    }

    public function test_admin_queue_filters_profiles_and_excludes_deleted_instructors(): void
    {
        $pending = $this->instructor();
        $approved = $this->instructor(['approval_status' => 'approved']);
        $deleted = $this->instructor();
        $deletedId = $deleted->instructorProfile()->sole()->id;
        $deleted->delete();
        $url = '/api/admin/instructor-profiles';

        $this->signInAs($approved)->getJson($url)->assertForbidden();
        $this->signInAs(User::factory()->create(['role' => 'admin']))->getJson("$url?approval_status=pending&per_page=1")
            ->assertOk()->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.user_id', $pending->id);
        $this->getJson("$url?approval_status=invalid")->assertUnprocessable()->assertJsonValidationErrors('approval_status');
        $this->getJson($url.'/'.$approved->instructorProfile()->sole()->id)->assertOk()
            ->assertJsonPath('data.instructor.email', $approved->email)->assertJsonPath('data.approval_status', 'approved');
        $this->getJson("$url/$deletedId")->assertNotFound();
        $this->patchJson("$url/$deletedId/approval", ['approval_status' => 'approved'])->assertNotFound();
    }

    private function instructor(array $attributes = []): User
    {
        $instructor = User::factory()->create(['role' => 'instructor']);
        $instructor->instructorProfile()->create($attributes + ['approval_status' => 'pending']);

        return $instructor;
    }

    private function signInAs(User $user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->actingAs($user, 'web');
    }
}
