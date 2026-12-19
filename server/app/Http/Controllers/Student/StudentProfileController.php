<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Http\Requests\Student\UpdateStudentProfileRequest;
use App\Http\Resources\Auth\UserResource;

class StudentProfileController extends Controller
{
    public function update(UpdateStudentProfileRequest $request): UserResource
    {
        $student = $request->user();
        $student->update($request->validated());

        return new UserResource($student->refresh());
    }
}
