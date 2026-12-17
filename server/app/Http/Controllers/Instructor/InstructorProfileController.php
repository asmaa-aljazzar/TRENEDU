<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Http\Requests\InstructorProfile\UpdateInstructorProfileRequest;
use App\Http\Resources\InstructorProfile\InstructorProfileResource;
use App\Models\InstructorProfile;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class InstructorProfileController extends Controller
{
    public function show(Request $request): InstructorProfileResource
    {
        Gate::authorize('manageOwn', InstructorProfile::class);

        return new InstructorProfileResource($request->user()->instructorProfile()->firstOrFail());
    }

    public function update(UpdateInstructorProfileRequest $request): InstructorProfileResource
    {
        $profile = $request->user()->instructorProfile()->firstOrFail();
        $profile->update($request->validated());

        return new InstructorProfileResource($profile->refresh());
    }

    public function submit(Request $request): InstructorProfileResource
    {
        Gate::authorize('manageOwn', InstructorProfile::class);

        $profile = DB::transaction(function () use ($request): InstructorProfile {
            $profile = $request->user()->instructorProfile()->lockForUpdate()->firstOrFail();
            abort_if($profile->approval_status === 'approved', 409, 'This profile is already approved.');

            if ($profile->approval_status === 'rejected') {
                $profile->approval_status = 'pending';
                $profile->rejection_reason = null;
                $profile->save();
            }

            return $profile;
        });

        return new InstructorProfileResource($profile);
    }
}
