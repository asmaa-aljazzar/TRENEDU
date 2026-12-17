<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\InstructorProfile\DecideInstructorProfileRequest;
use App\Http\Requests\InstructorProfile\IndexInstructorProfileRequest;
use App\Http\Resources\InstructorProfile\InstructorProfileResource;
use App\Models\InstructorProfile;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class InstructorProfileReviewController extends Controller
{
    public function index(IndexInstructorProfileRequest $request): AnonymousResourceCollection
    {
        $profiles = $this->profiles()->with('user')->orderBy('id');
        if ($request->validated('approval_status') !== null) {
            $profiles->where('approval_status', $request->validated('approval_status'));
        }

        return InstructorProfileResource::collection(
            $profiles->paginate($request->integer('per_page', 15))->withQueryString()
        );
    }

    public function show(InstructorProfile $instructorProfile): InstructorProfileResource
    {
        Gate::authorize('review', InstructorProfile::class);

        return new InstructorProfileResource($this->profiles()->with('user')->findOrFail($instructorProfile->id));
    }

    public function decide(DecideInstructorProfileRequest $request, InstructorProfile $instructorProfile): InstructorProfileResource
    {
        $profile = DB::transaction(function () use ($request, $instructorProfile): InstructorProfile {
            $profile = $this->profiles()->lockForUpdate()->findOrFail($instructorProfile->id);
            $status = $request->validated('approval_status');

            if ($status === 'approved') {
                if ($profile->approval_status !== 'approved' || $profile->approved_at === null) {
                    $profile->approved_by = $request->user()->id;
                    $profile->approved_at = now();
                }
            } else {
                $profile->approved_by = null;
                $profile->approved_at = null;
            }

            $profile->approval_status = $status;
            $profile->rejection_reason = $status === 'rejected' ? $request->validated('rejection_reason') : null;
            $profile->save();

            return $profile->load('user');
        });

        return new InstructorProfileResource($profile);
    }

    private function profiles(): Builder
    {
        return InstructorProfile::query()
            ->whereHas('user', fn (Builder $user) => $user->where('role', 'instructor')->whereNull('users.deleted_at'));
    }
}
