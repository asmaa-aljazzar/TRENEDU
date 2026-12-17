<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreInstructorRequest;
use App\Http\Resources\Admin\InstructorResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use RuntimeException;

class InstructorController extends Controller
{
    public function store(StoreInstructorRequest $request): JsonResponse
    {
        $user = DB::transaction(function () use ($request): User {
            $user = new User($request->safe()->only(['name', 'email', 'locale']));
            $user->password = Str::random(64);
            $user->role = 'instructor';
            $user->status = 'active';
            $user->save();

            $requiresApproval = $request->boolean('requires_approval');
            $user->instructorProfile()->create([
                ...$request->safe()->only(['headline', 'bio', 'portfolio_url']),
                'approval_status' => $requiresApproval ? 'pending' : 'approved',
                'approved_by' => $requiresApproval ? null : $request->user()->id,
                'approved_at' => $requiresApproval ? null : now(),
            ]);

            if (Password::sendResetLink(['email' => $user->email]) !== Password::RESET_LINK_SENT) {
                throw new RuntimeException('Unable to create the instructor password setup link.');
            }

            return $user;
        });

        return (new InstructorResource($user->fresh()->load('instructorProfile')))->additional([
            'message' => 'Instructor created. A password setup email has been queued.',
        ])->response()->setStatusCode(201);
    }
}
