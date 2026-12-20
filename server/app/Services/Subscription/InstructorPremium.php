<?php

namespace App\Services\Subscription;

use App\Models\Subscription;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Throwable;

class InstructorPremium
{
    public const MONTHLY_QUIZZES = 20;

    public function active(User $user): bool
    {
        return $user->subscriptions()->where('status', 'active')
            ->where('paid_through_at', '>', now())->get()
            ->contains(fn (Subscription $subscription) => $subscription->grantsPremium());
    }

    public function summary(User $user): array
    {
        return [
            'active' => $this->active($user),
            'monthly_limit' => self::MONTHLY_QUIZZES,
            'used' => $this->usage($user, $this->month())->count(),
            'resets_at' => now('UTC')->startOfMonth()->addMonth()->toISOString(),
        ];
    }

    public function generate(User $user, callable $generate): mixed
    {
        if ($user->role === 'admin') {
            return $generate();
        }

        $month = $this->month();
        $reservation = DB::transaction(function () use ($user, $month): int {
            User::query()->lockForUpdate()->findOrFail($user->id);
            abort_unless($this->active($user), 403, 'An active Instructor Premium subscription is required.');
            abort_if($this->usage($user, $month)->count() >= self::MONTHLY_QUIZZES, 429,
                'Your monthly AI quiz allowance has been used.');

            return DB::table('instructor_quiz_usage')->insertGetId(['instructor_id' => $user->id, 'month' => $month]);
        });

        try {
            return $generate();
        } catch (Throwable $error) {
            $this->usage($user, $month)->where('id', $reservation)->delete();
            throw $error;
        }
    }

    private function usage(User $user, string $month): \Illuminate\Database\Query\Builder
    {
        return DB::table('instructor_quiz_usage')->where('instructor_id', $user->id)->where('month', $month);
    }

    private function month(): string
    {
        return now('UTC')->startOfMonth()->toDateString();
    }
}
