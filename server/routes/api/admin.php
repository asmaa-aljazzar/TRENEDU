<?php

use App\Http\Controllers\Admin\InstructorController;
use App\Http\Controllers\Admin\InstructorProfileReviewController;
use App\Http\Controllers\Admin\UserManagementController;
use App\Http\Controllers\Admin\CategoryController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Course\CourseController;
use App\Http\Controllers\Lesson\LessonController;
use App\Http\Controllers\Lesson\ResourceController;
use App\Http\Controllers\Lesson\TaskController;
use App\Http\Controllers\Submission\SubmissionController;
use App\Http\Controllers\Enrollment\EnrollmentController;
use App\Http\Controllers\Progress\LessonProgressController;
use App\Http\Controllers\Order\OrderController;
use App\Http\Controllers\Review\ManageReviewController;
use App\Http\Controllers\Review\ManageReviewReportController;
use App\Http\Controllers\Subscription\SubscriptionController;
use App\Http\Controllers\Dashboard\AdminDashboardController;
use App\Http\Controllers\Billing\InstructorSettlementController;

Route::prefix('admin')->name('admin.')->middleware('admin')->group(function () {
    Route::get('settlements', [InstructorSettlementController::class, 'index'])
        ->middleware('cache.headers:private;no_store')->name('settlements.index');
    Route::get('dashboard', [AdminDashboardController::class, 'show'])
        ->middleware('cache.headers:private;no_store')->name('dashboard.show');
    Route::apiResource('users', UserManagementController::class)->only(['index', 'show']);
    Route::patch('users/{user}/status', [UserManagementController::class, 'updateStatus'])->name('users.status');
    Route::apiResource('instructor-profiles', InstructorProfileReviewController::class)->only(['index', 'show']);
    Route::patch('instructor-profiles/{instructor_profile}/approval', [InstructorProfileReviewController::class, 'decide'])
        ->name('instructor-profiles.approval');
    Route::apiResource('subscriptions', SubscriptionController::class)->only(['index', 'show']);
    Route::apiResource('orders', OrderController::class)->only(['index', 'show']);
    Route::apiResource('review-reports', ManageReviewReportController::class)->only(['index', 'show']);
    Route::patch('review-reports/{review_report}', [ManageReviewReportController::class, 'update'])
        ->name('review-reports.update');
    Route::apiResource('courses.reviews', ManageReviewController::class)->only('index');
    Route::patch('courses/{course}/reviews/{review}/visibility', [ManageReviewController::class, 'moderate'])
        ->scopeBindings()->name('courses.reviews.visibility');
    Route::get('courses/{course}/enrollments/{enrollment}/progress', [LessonProgressController::class, 'index'])
        ->scopeBindings()->name('courses.enrollments.progress.index');
    Route::apiResource('courses.enrollments', EnrollmentController::class)->only(['index', 'show', 'update'])->scoped();
    Route::apiResource('categories', CategoryController::class);
    Route::apiResource('courses', CourseController::class);
    Route::apiResource('courses.lessons', LessonController::class)->scoped();
    Route::apiResource('courses.lessons.resources', ResourceController::class)->scoped();
    Route::post('courses/{course}/lessons/{lesson}/tasks/generate-quiz', [TaskController::class, 'generate'])
        ->scopeBindings()->middleware('throttle:6,1,learning-ai')->name('courses.lessons.tasks.generate-quiz');
    Route::post('courses/{course}/lessons/{lesson}/tasks/{task}/submissions/{submission}/suggest-grade', [SubmissionController::class, 'suggestGrade'])
        ->scopeBindings()->middleware('throttle:6,1,learning-ai')->name('courses.lessons.tasks.submissions.suggest-grade');
    Route::apiResource('courses.lessons.tasks', TaskController::class)->scoped();
    Route::apiResource('courses.lessons.tasks.submissions', SubmissionController::class)
        ->only(['index', 'show', 'update'])->scoped();
    Route::apiResource('instructors', InstructorController::class)->only('store');
});
