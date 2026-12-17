<?php

use App\Http\Controllers\Course\CourseController;
use App\Models\Course;
use Illuminate\Support\Facades\Route;

Route::prefix('instructor')->name('instructor.')->can('teach', Course::class)->group(function () {
    Route::apiResource('courses', CourseController::class);
});
