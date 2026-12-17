<?php

use App\Http\Controllers\Submission\SubmissionController;
use Illuminate\Support\Facades\Route;

Route::prefix('student')->name('student.')->group(function () {
    Route::apiResource('courses.lessons.tasks.submissions', SubmissionController::class)
        ->only(['index', 'store', 'show'])->scoped();
});
