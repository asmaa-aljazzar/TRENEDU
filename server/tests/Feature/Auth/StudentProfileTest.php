<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StudentProfileTest extends TestCase
{
    use RefreshDatabase;

    private const UPDATE_URL = '/api/student/profile';

    public function test_student_can_update_only_their_own_profile_and_reload_it(): void
    {
        $student = User::factory()->create(['name' => 'Lina', 'locale' => 'en']);
        $otherStudent = User::factory()->create(['name' => 'Nour', 'locale' => 'en']);

        $this->actingAs($student)
            ->patchJson(self::UPDATE_URL, ['name' => 'Lina Haddad', 'locale' => 'ar'])
            ->assertOk()
            ->assertJsonPath('data.name', 'Lina Haddad')
            ->assertJsonPath('data.locale', 'ar')
            ->assertJsonPath('data.email', $student->email)
            ->assertJsonPath('data.role', 'student');

        $this->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('data.name', 'Lina Haddad')
            ->assertJsonPath('data.locale', 'ar');

        $this->assertDatabaseHas('users', ['id' => $student->id, 'name' => 'Lina Haddad', 'locale' => 'ar']);
        $this->assertDatabaseHas('users', ['id' => $otherStudent->id, 'name' => 'Nour', 'locale' => 'en']);
    }

    public function test_invalid_or_read_only_fields_leave_saved_values_unchanged(): void
    {
        $student = User::factory()->create(['name' => 'Lina', 'locale' => 'en']);
        $otherStudent = User::factory()->create(['name' => 'Nour']);

        $this->actingAs($student)
            ->patchJson(self::UPDATE_URL, [
                'name' => 'Edited name',
                'locale' => 'invalid',
                'student_id' => $otherStudent->id,
                'email' => 'other@example.com',
                'role' => 'admin',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['locale', 'student_id', 'email', 'role']);

        $this->assertDatabaseHas('users', ['id' => $student->id, 'name' => 'Lina', 'role' => 'student', 'locale' => 'en']);
        $this->assertDatabaseHas('users', ['id' => $otherStudent->id, 'name' => 'Nour']);
    }

    public function test_guests_and_other_roles_cannot_update_a_student_profile(): void
    {
        $this->patchJson(self::UPDATE_URL, ['name' => 'Changed'])->assertUnauthorized();

        $this->actingAs(User::factory()->instructor()->create())
            ->patchJson(self::UPDATE_URL, ['name' => 'Changed'])
            ->assertForbidden();
    }
}
