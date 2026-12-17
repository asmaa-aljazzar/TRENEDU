<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\IndexUserRequest;
use App\Http\Requests\Admin\UpdateUserStatusRequest;
use App\Http\Resources\Admin\ManagedUserResource;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;

class UserManagementController extends Controller
{
    public function index(IndexUserRequest $request): AnonymousResourceCollection
    {
        $users = User::query()->orderBy('id');
        foreach ($request->safe()->only(['role', 'status']) as $field => $value) {
            $users->where($field, $value);
        }

        $search = $request->validated('search');
        if ($search !== null) {
            $pattern = '%'.strtr(Str::lower($search), ['!' => '!!', '%' => '!%', '_' => '!_']).'%';
            $users->where(fn (Builder $query) => $query->whereRaw("LOWER(name) LIKE ? ESCAPE '!'", [$pattern])
                ->orWhereRaw("LOWER(email) LIKE ? ESCAPE '!'", [$pattern]));
        }

        return ManagedUserResource::collection(
            $users->paginate($request->integer('per_page', 15))->withQueryString()
        );
    }

    public function show(User $user): ManagedUserResource
    {
        Gate::authorize('manage', User::class);

        return $this->detail($user);
    }

    public function updateStatus(UpdateUserStatusRequest $request, User $user): ManagedUserResource
    {
        $adminId = $request->user()->id;
        $status = $request->validated('status');
        abort_if($adminId === $user->id && $status === 'suspended', 409, 'You cannot suspend your own account.');

        $updated = DB::transaction(function () use ($adminId, $user, $status): User {
            // Lock both accounts in the same order and recheck the actor before writing.
            $locked = User::query()->whereKey([$adminId, $user->id])->orderBy('id')->lockForUpdate()->get()->keyBy('id');
            $admin = $locked->get($adminId);
            $target = $locked->get($user->id);

            abort_unless($admin instanceof User, 403);
            Gate::forUser($admin)->authorize('manage', User::class);
            abort_unless($target instanceof User, 404);

            if ($target->status === $status) {
                return $target;
            }

            $target->status = $status;
            $target->setRememberToken(null);
            $target->tokens()->delete();

            if (config('session.driver') === 'database') {
                DB::connection(config('session.connection'))->table(config('session.table'))
                    ->where('user_id', $target->id)->delete();
            }
            $target->save();

            return $target;
        }, 3);

        return $this->detail($updated);
    }

    private function detail(User $user): ManagedUserResource
    {
        if ($user->role === 'instructor') {
            $user->load('instructorProfile:id,user_id,headline,approval_status');
        }

        return new ManagedUserResource($user);
    }
}
