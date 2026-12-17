<?php

namespace Database\Seeders;

use App\Models\User;
use Database\Factories\InstructorProfileFactory;
use Database\Factories\UserFactory;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use LogicException;

class DemoAccountsSeeder extends Seeder
{
    public const PASSWORD = 'DemoAccess2026!';

    public function run(): void
    {
        if (! app()->environment('local', 'testing')) {
            throw new LogicException('Demo seeders require the local or testing environment.');
        }

        DB::transaction(function (): void {
            $admin = $this->account('admin', 'TRENEDU Demo Admin', UserFactory::new()->admin());
            $this->account('student', 'Rana Haddad', UserFactory::new());
            $this->account('student.second', 'Omar Saleh', UserFactory::new());
            $this->account('student.new', 'Lina Nasser', UserFactory::new());
            $this->account('student.unverified', 'Maya Ali', UserFactory::new()->unverified());
            $this->account('student.suspended', 'Samir Faris', UserFactory::new()->suspended());

            $instructor = $this->account('instructor', 'Yousef Karim', UserFactory::new()->instructor());
            $sandbox = $this->account('instructor.sandbox', 'Dina Mansour', UserFactory::new()->instructor());
            $pending = $this->account('instructor.pending', 'Noor Sami', UserFactory::new()->instructor());
            $rejected = $this->account('instructor.rejected', 'Nabil Amin', UserFactory::new()->instructor());

            foreach ([$instructor, $sandbox] as $approved) {
                $this->profile($approved, InstructorProfileFactory::new()->approved($admin));
            }
            $this->profile($pending, InstructorProfileFactory::new());
            $this->profile($rejected, InstructorProfileFactory::new()->rejected());
        });
    }

    private function account(string $alias, string $name, UserFactory $factory): User
    {
        $email = $alias.'@trenedu.test';

        return User::withTrashed()->where('email', $email)->first()
            ?? $factory->create(['email' => $email, 'name' => $name, 'password' => self::PASSWORD]);
    }

    private function profile(User $user, InstructorProfileFactory $factory): void
    {
        if (! $user->instructorProfile()->exists()) {
            $factory->for($user)->create();
        }
    }
}
