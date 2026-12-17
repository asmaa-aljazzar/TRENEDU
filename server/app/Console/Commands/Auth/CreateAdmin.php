<?php

namespace App\Console\Commands\Auth;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;

class CreateAdmin extends Command
{
    protected $signature = 'app:create-admin {email} {--name=}';

    protected $description = 'Create an administrator account using a hidden password prompt';

    public function handle(): int
    {
        $data = [
            'email' => Str::lower(trim($this->argument('email'))),
            'name' => $this->option('name') ?: $this->ask('Name'),
            'password' => $this->secret('Password (at least 12 characters, letters and numbers)'),
            'password_confirmation' => $this->secret('Confirm password'),
        ];

        $validator = Validator::make($data, [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::min(12)->letters()->numbers()],
        ]);

        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $error) {
                $this->error($error);
            }

            return self::FAILURE;
        }

        $user = new User(collect($data)->only(['name', 'email', 'password'])->all());
        $user->role = 'admin';
        $user->status = 'active';
        $user->save();

        $this->info('Administrator created. You can now log in.');

        return self::SUCCESS;
    }
}
